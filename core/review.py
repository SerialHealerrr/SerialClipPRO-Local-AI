"""Bases de revisão independentes dos temporários de cada pipeline."""
import json
import math
import os
import re
import shutil
from core.textos import tr
import subprocess
import tempfile
import uuid
from pathlib import Path

from core.config import DATA_DIR, PASTA_DESTINO, PASTA_EXPORTADOS, PASTA_TEMP
from core.clip_order import chave_corte
from core.transcription import salvar_json
from core.subtitles import grupos_para_revisao, palavras_da_frase, escrever_ass, filtro_legenda, linha_titulo, texto_titulo
from core.composition import compor_video, posicao_da_legenda, modo_podcast, trechos_sem_divisao
from core.planos import segmentos_do_corte
from core import efeitos as efeitos_corte
from core.branding import filtro_marca, config_legenda
from core.execution import executar_comando, PipelineCancelado
from core.encoders import renderizar, medir_volume, args_audio
from core.erros import ErroFFmpeg
from core import registro
from core.registro import ARQUIVO_ATIVIDADE

ROOT = DATA_DIR / 'cache_revisao'


def pasta(identificador):
    if not re.fullmatch(r'[0-9a-f]{32}', identificador):
        raise ValueError(tr('revisao.id_invalido'))
    destino = (ROOT / identificador).resolve()
    if destino.parent != ROOT.resolve():
        raise ValueError(tr('revisao.fora_cache'))
    return destino


def guardar(corte, nome, config, marca, largura, altura, sessao, execucao=None):
    ROOT.mkdir(parents=True, exist_ok=True)
    tamanho = Path(corte['trecho_path']).stat().st_size
    if shutil.disk_usage(ROOT).free < tamanho + 64 * 1024 * 1024:
        raise OSError(tr('revisao.sem_espaco'))
    identificador = uuid.uuid4().hex
    with tempfile.TemporaryDirectory(prefix='pendente_', dir=ROOT) as temporario:
        base = Path(temporario)
        shutil.copyfile(corte['trecho_path'], base / 'original.mp4')
        marca_salva = dict(marca) if marca else None
        if marca:
            shutil.copyfile(marca['arquivo'], base / 'marca.png')
            marca_salva.pop('arquivo', None)
        # O tempo de cada palavra fica guardado para a legenda animada na revisão.
        grupos = grupos_para_revisao(corte['palavras'])
        salvar_json(base / 'dados.json', dict(id=identificador, sessao=sessao, nome=nome,
            duracao=corte['duracao'], config=config, marca=marca_salva, largura=largura,
            altura=altura, legendas=grupos, revisao=0,
            titulo=texto_titulo((corte.get('curadoria') or {}).get('titulo')),
            # Montagem (Juntar os trechos): onde um pedaço encontra o outro, para a aba ③ marcar.
            **({'emendas': corte['emendas']} if corte.get('emendas') else {})))
        if corte.get('reserva_origem'):
            from core.review_margin import preparar
            from core.config import atualizar_estado, estado_pipeline, estado_lock
            with estado_lock:
                progresso = estado_pipeline['progresso_pct']
            atualizar_estado(tr('status.reserva_revisao'), 3, progresso)
            reserva = base / 'reserva.mp4'
            try:
                adicionais = preparar(corte['reserva_origem'], reserva, execucao)
            except PipelineCancelado:
                raise
            except Exception as erro:  # noqa: BLE001 - a margem é opcional; o corte já está pronto
                # Arquivo da margem ausente, curto ou ilegível: o corte fica sem a margem de ajuste, como os
                # antigos, em vez de perder o vídeo já renderizado e parar a execução.
                registro.aviso(registro.categoria_de(erro, 'fonte'),
                               f'Revisão: corte {nome} guardado sem a margem de ajuste ({erro}).')
                adicionais = None
            finally:
                reserva.with_suffix('.progress.txt').unlink(missing_ok=True)
            if adicionais is None:
                reserva.unlink(missing_ok=True)
            else:
                reserva.replace(base / 'original.mp4')
                dados = json.loads((base / 'dados.json').read_text(encoding='utf-8'))
                dados.update(adicionais)
                salvar_json(base / 'dados.json', dados)
        # Publicação atômica: somente bases completas se tornam visíveis.
        destino = pasta(identificador)
        base.replace(destino)
    return identificador


def carregar(identificador):
    base = pasta(identificador)
    dados = json.loads((base / 'dados.json').read_text(encoding='utf-8'))
    if not (base / 'original.mp4').is_file():
        raise FileNotFoundError(tr('revisao.original_removido'))
    if Path(dados['nome']).name != dados['nome'] or '/' in dados['nome'] or '\\' in dados['nome']:
        raise ValueError(tr('galeria.nome_invalido'))
    return dados


def listar():
    bases = {}
    for arquivo in ROOT.glob('*/dados.json'):
        try:
            dados = carregar(arquivo.parent.name)
            # Quantos efeitos o corte tem (o selo nos cards da Revisão e da Edição).
            bases[dados['nome']] = (dados['id'], len(dados.get('efeitos') or []))
        except (OSError, ValueError, KeyError):
            continue
    videos = {}
    for origem, diretorio in [('salvo', PASTA_DESTINO), ('exportado', PASTA_EXPORTADOS)]:
        for arquivo in Path(diretorio).glob('*.mp4'):
            identificador, efeitos = bases.get(arquivo.name, (None, 0))
            item = videos.setdefault(arquivo.name, dict(nome=arquivo.name, id=identificador, efeitos=efeitos, origens=[]))
            item['origens'].append(origem)
    return sorted(videos.values(), key=lambda item: chave_corte(item['nome']))


def _tamanho(caminho):
    if caminho.is_file():
        return caminho.stat().st_size
    return sum(p.stat().st_size for p in caminho.rglob('*') if p.is_file())


def _pasta_dedicada(pasta, nome):
    # Só as pastas próprias do app: nunca transcrições, finais ou exportados.
    pasta = Path(pasta)
    if pasta.resolve() != (DATA_DIR.resolve() / nome) or pasta.is_symlink():
        raise ValueError(tr('revisao.cache_invalido'))
    return pasta


def descartaveis(manter_preview=None, previews_ativos=()):
    """O que Limpar cache remove: dados do app que nenhum corte usa mais.

    Fica a base de cada corte que ainda está em Prontos ou Exportados, o preview que
    está sendo gerado e o preview do vídeo aberto no estúdio (``manter_preview``).
    Dos registros, só as cópias antigas da atividade: o desktop.log atual está aberto pelo
    app, e o errors.log (com as cópias) é o que o usuário anexa num Issue; nunca sai.
    """
    raiz = _pasta_dedicada(ROOT, 'cache_revisao')
    temp = _pasta_dedicada(PASTA_TEMP, 'temp_clip_cache')
    vivos = {p.name for d in (PASTA_DESTINO, PASTA_EXPORTADOS) for p in Path(d).glob('*.mp4')}
    bases, mantidas, temporarios = [], 0, []
    for item in (raiz.iterdir() if raiz.is_dir() else ()):
        if not item.is_dir():
            continue
        try:
            if carregar(item.name)['nome'] in vivos:
                mantidas += 1
                continue
        except (OSError, ValueError, KeyError):
            pass  # base quebrada, incompleta ou sem dados: também é descartável
        bases.append(item)
    for item in (temp.iterdir() if temp.is_dir() else ()):
        nome = item.name
        if item.is_dir():
            # Sobras de execuções interrompidas; o preview em andamento usa preview_job_.
            if nome.startswith('pipeline_') or (nome.startswith('preview_job_') and not previews_ativos):
                temporarios.append(item)
        elif (nome.startswith('preview_') and nome.endswith('.mp4')
              and nome != manter_preview and nome not in previews_ativos):
            temporarios.append(item)
    logs = DATA_DIR / 'logs'
    copia_antiga = re.compile(re.escape(ARQUIVO_ATIVIDADE) + r'\.\d+')
    registros = [item for item in (logs.iterdir() if logs.is_dir() and not logs.is_symlink() else ())
                 if item.is_file() and copia_antiga.fullmatch(item.name)]
    return dict(bases=bases, mantidas=mantidas, temporarios=temporarios, registros=registros,
                antigos=_sem_uso_recente())


#: Transcrições e relatórios sem uso há mais que isso (dias) entram no Limpar cache.
DIAS_SEM_USO = 30


def _sem_uso_recente():
    """Transcrições (cache para refazer um vídeo rápido) e relatórios de curadoria sem uso há DIAS_SEM_USO.

    Uma transcrição reaproveitada renova a data (transcription.ler_json). O relatório da última execução,
    aberto pelo link do Monitoramento, fica sempre.
    """
    import time
    from core.config import estado_pipeline
    limite = time.time() - DIAS_SEM_USO * 86400
    atual = os.path.basename(estado_pipeline.get('relatorio_curadoria') or '')
    preservar = {atual, atual[:-5] + '_amostras.json'} if atual.endswith('.json') else set()
    antigos = []
    for nome in ('transcricoes', 'relatorios_curadoria'):
        pasta = DATA_DIR / nome
        if not pasta.is_dir() or pasta.is_symlink():
            continue
        pasta = _pasta_dedicada(pasta, nome)
        # Só os caches do app (.json): qualquer outro arquivo deixado ali (um .gitkeep) não é dele.
        for arquivo in pasta.rglob('*.json'):
            try:
                if (arquivo.is_file() and not arquivo.is_symlink() and arquivo.name not in preservar
                        and arquivo.stat().st_mtime < limite):
                    antigos.append(arquivo)
            except OSError:
                continue
    return antigos


def estatisticas(manter_preview=None, previews_ativos=()):
    itens = descartaveis(manter_preview, previews_ativos)
    return dict(bases=len(itens['bases']), mantidas=itens['mantidas'],
                bytes_bases=sum(map(_tamanho, itens['bases'])),
                bytes_temporarios=sum(map(_tamanho, itens['temporarios'])),
                bytes_registros=sum(map(_tamanho, itens['registros'])),
                bytes_antigos=sum(map(_tamanho, itens['antigos'])))


def limpar(manter_preview=None, previews_ativos=()):
    """Remove o que ``descartaveis`` lista; um arquivo em uso fica para a próxima limpeza."""
    itens = descartaveis(manter_preview, previews_ativos)
    liberados = 0
    for item in itens['bases'] + itens['temporarios'] + itens['registros'] + itens['antigos']:
        tamanho = _tamanho(item)
        try:
            if item.is_dir():
                shutil.rmtree(item)
            else:
                item.unlink()
            liberados += tamanho
        except OSError:
            liberados += tamanho - (_tamanho(item) if item.exists() else 0)
    return liberados


def limites(dados, inicio=None, fim=None):
    inicio = dados.get('inicio_corte', 0.) if inicio is None else inicio
    fim = dados.get('fim_corte', dados['duracao']) if fim is None else fim
    if not all(isinstance(t, (int, float)) and math.isfinite(t) for t in (inicio, fim)) or not 0 <= inicio < fim <= dados['duracao'] + .001:
        raise ValueError(tr('revisao.limites_invalidos'))
    return inicio, min(fim, dados['duracao'])


def palavras_no_intervalo(grupos, inicio, fim):
    return [[dict(start=max(0., p['start']-inicio), end=min(fim-inicio, p['end']-inicio), word=p['word'])
             for p in g['palavras'] if p['end'] > inicio and p['start'] < fim] for g in grupos]


def onda(identificador):
    """Picos do áudio do original da base (core/efeitos.picos_do_audio), guardados na própria base."""
    base = pasta(identificador)
    original = base/'original.mp4'
    marca = [original.stat().st_size, original.stat().st_mtime_ns]
    arquivo = base/'onda.json'
    try:
        salvo = json.loads(arquivo.read_text(encoding='utf-8'))
        if salvo.get('marca') == marca:
            return salvo
    except (OSError, ValueError, AttributeError):
        pass
    resultado = {'marca': marca, 'por_segundo': efeitos_corte.PICOS_POR_SEGUNDO,
                 'picos': efeitos_corte.picos_do_audio(original, executar_comando)}
    if resultado['picos']:
        salvar_json(arquivo, resultado)
    return resultado


def aplicar(identificador, legendas, revisao, enquadramento=None, inicio=None, fim=None, titulo=None,
            altura_legenda=..., efeitos=...):
    """Refaz o corte com as legendas revisadas.

    ``enquadramento`` (mesmo formato do studio-config) vale só para este corte:
    substitui o da execução e fica salvo na base depois de um render válido.
    ``titulo``: o título deste corte (vazio = sem título); ausente mantém o salvo na base.
    ``altura_legenda``: altura (%) da legenda só neste corte, no lugar da posição da Marca do Canal;
    None volta ao padrão da Marca e ausente (``...``) mantém o salvo na base.
    ``efeitos``: a lista da aba ③ (core/efeitos.py), com os tempos do original; ausente mantém a salva.
    """
    from core.pipeline import validar_video
    dados = carregar(identificador)
    inicio, fim = limites(dados, inicio, fim)
    # Guardados inteiros (core/efeitos.normalizar); no render, só os que cabem no intervalo atual.
    salvos = efeitos_corte.normalizar(dados.get('efeitos', []) if efeitos is ... else efeitos, dados['duracao'])
    lista = efeitos_corte.validar(efeitos_corte.ajustar(salvos, inicio, fim), inicio, fim)
    partes = efeitos_corte.pedacos(lista, inicio, fim)
    duracao = efeitos_corte.duracao_final(partes)
    opcoes_legenda = config_legenda()
    config = {**enquadramento, 'enquadramento_feito': True} if enquadramento else dados['config']
    if dados['revisao'] != revisao:
        raise ValueError(tr('revisao.legenda_mudou'))
    anterior = 0
    for grupo in legendas:
        if grupo['start'] < anterior or grupo['end'] <= grupo['start'] or grupo['end'] > dados['duracao'] + .1:
            raise ValueError(tr('revisao.tempos'))
        anterior = grupo['end']
    titulo = texto_titulo(dados.get('titulo') if titulo is None else titulo)
    if altura_legenda is ...:
        altura_legenda = dados.get('altura_legenda')
    posicao, altura = (('manual', altura_legenda) if altura_legenda is not None
                       else (opcoes_legenda['posicao_legenda'], opcoes_legenda.get('altura_legenda', 50)))
    base = pasta(identificador)
    with tempfile.TemporaryDirectory(prefix='render_', dir=base) as temporario:
        tmp = Path(temporario)
        # Frases sem alteração mantêm o tempo real de cada palavra; as editadas são estimadas.
        legendas = [{**g, 'palavras': palavras_da_frase(g, dados['legendas'])} for g in legendas]
        legenda = tmp / 'legenda.ass'
        fonte = base/'original.mp4'
        if efeitos_corte.tem_tempo(lista):
            fonte = tmp/'selecao.mp4'
            efeitos_corte.recortar(base/'original.mp4', fonte, partes, executar_comando)
        elif inicio > 0 or fim < dados['duracao']:
            fonte = tmp/'selecao.mp4'
            recorte = executar_comando(['ffmpeg', '-y', '-ss', str(inicio), '-i', str(base/'original.mp4'),
                                         '-t', str(fim-inicio), '-c:v', 'libx264', '-preset', 'ultrafast',
                                         '-crf', '18', '-c:a', 'aac', '-b:a', '192k', str(fonte)],
                                        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=300)
            if recorte.returncode:
                raise ErroFFmpeg(tr('ffmpeg.revisao'), recorte.stderr)
        segmentos = segmentos_do_corte(config, fonte, duracao,
            lambda comando, binario=False: executar_comando(comando, stdout=subprocess.PIPE,
                                                            stderr=subprocess.PIPE, text=not binario),
            dados['largura'], dados['altura'])
        com_legenda = bool(legendas) and opcoes_legenda.get('mostrar_legenda', True)
        linha = linha_titulo(titulo, duracao, opcoes_legenda)
        palavras = (efeitos_corte.remapear_palavras(legendas, partes) if efeitos_corte.tem_tempo(lista)
                    else palavras_no_intervalo(legendas, inicio, fim))
        escrever_ass(legenda, palavras if com_legenda else [],
                     opcoes_legenda['estilo_legenda'],
                     centro=posicao_da_legenda(config, segmentos, posicao, altura), titulo=linha)
        # Zoom e tremor entram antes da legenda: a imagem amplia e treme, o texto fica firme.
        camera = efeitos_corte.filtro_camera(lista, partes) + efeitos_corte.filtro_transicoes(lista, partes)
        filtro, altura = compor_video(config, dados['largura'], dados['altura'],
                                      camera + (filtro_legenda(legenda, opcoes_legenda) if com_legenda or linha else ''),
                                      segmentos)
        entradas = ['ffmpeg', '-y', '-i', str(fonte)]
        saida = '[v_final]'
        if dados['marca']:
            entradas += ['-i', str(base/'marca.png')]
            filtro += ';' + filtro_marca(dados['marca'], altura, topo=modo_podcast(config),
                                         sem_divisao=trechos_sem_divisao(config, segmentos))
            saida = '[v_marca]'
        video = tmp/'corrigido.mp4'
        audio_final = args_audio(medir_volume(fonte, lambda comando: executar_comando(
            comando, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)))
        nome_encoder, resultado = renderizar(
            lambda codec: entradas + ['-filter_complex', filtro, '-map', saida, '-map', '0:a'] + codec
                          + audio_final + [str(video)],
            lambda comando: executar_comando(comando, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                monitor=lambda t: registro.atividade('ffmpeg', f'[Revisão] Renderizando {dados["nome"]}: {t:.0f}s')),
            '[Revisão]')
        if nome_encoder is None:
            raise ErroFFmpeg(tr('ffmpeg.revisao'), resultado.stderr)
        validar_video(str(video))
        # Exportações anteriores nunca são sobrescritas.
        destino = Path(PASTA_DESTINO)/dados['nome']
        os.replace(video, destino)
        dados.update(legendas=legendas, config=config, revisao=revisao+1,
                     inicio_corte=inicio, fim_corte=fim, titulo=titulo, altura_legenda=altura_legenda, efeitos=salvos)
        salvar_json(base/'dados.json', dados)
