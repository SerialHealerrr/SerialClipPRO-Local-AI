import os
from core.textos import tr
import shutil
import time
import threading
import re
import uuid
from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, Request
from fastapi.responses import JSONResponse, FileResponse
from core.context_pipeline import REPORT_DIR
from core.clip_order import chave_corte
from core import publicacao
from core import registro as registro_log
import json
from api.origem import origem_permitida
from api.models import PipelineRequest, StudioConfigRequest, ExportRequest, PlanosPreviewRequest
from core.pipeline import executar_pipeline_background, gerar_preview_estudio, obter_chave_unica
from core.execution import reservar_execucao, finalizar_execucao, solicitar_cancelamento
from core.config import (
    estado_pipeline, formatar_tempo, carregar_config_estudio, 
    salvar_config_estudio, PASTA_DESTINO, PASTA_EXPORTADOS, PASTA_TEMP, estado_lock
)

router = APIRouter()

preview_lock = threading.Lock()
previews_ativos = set()
# Motivo da última falha de cada preview, para o estúdio parar de esperar e avisar. Só os mais recentes:
# o estúdio pergunta pelo vídeo aberto, e um app que fica dias aberto não acumula falhas antigas.
previews_erros = {}
MAXIMO_PREVIEWS_ERROS = 20


def _registrar_falha_preview(nome_arquivo, motivo):
    with preview_lock:
        previews_erros.pop(nome_arquivo, None)
        previews_erros[nome_arquivo] = motivo
        while len(previews_erros) > MAXIMO_PREVIEWS_ERROS:
            previews_erros.pop(next(iter(previews_erros)))


def exigir_pedido_local(request: Request):
    """Ações que abrem janelas do Windows só atendem a própria máquina e a interface do app."""
    if not request.client or request.client.host not in ('127.0.0.1', '::1', 'testclient'):
        raise HTTPException(403, tr('seletor.so_local'))
    if not origem_permitida(request):
        raise HTTPException(403, tr('seletor.origem'))


@router.post('/selecionar-video')
def selecionar_video(request: Request):
    from core.file_picker import selecionar_video as escolher
    exigir_pedido_local(request)
    try:
        return {'caminho': escolher()}
    except Exception as erro:
        raise HTTPException(503, tr('seletor.falhou', erro=erro)) from erro


def executar_preview(entrada, nome_arquivo):
    try:
        return gerar_preview_estudio(entrada, nome_arquivo,
                                     ao_falhar=lambda motivo: _registrar_falha_preview(nome_arquivo, motivo))
    finally:
        with preview_lock:
            previews_ativos.discard(nome_arquivo)

@router.post("/iniciar-pipeline")
def iniciar_pipeline(data: PipelineRequest, background_tasks: BackgroundTasks):
    execucao = reservar_execucao()
    if execucao is None:
        raise HTTPException(status_code=409, detail=tr('pipeline.ja_em_execucao'))
    try:
        background_tasks.add_task(executar_pipeline_background, data.entrada, data.max_cortes, execucao, data.ignorar_inicio_segundos,
                                  modo_curadoria=data.modo_curadoria, termos_jogo=data.termos_jogo,
                                  limite_amostras=data.limite_amostras, idioma=data.idioma, foco=data.foco,
                                  trechos=[t.model_dump(exclude_none=True) for t in data.trechos] if data.modo_curadoria == 'manual' else None,
                                  juntar=data.juntar and data.modo_curadoria == 'manual')
    except Exception:
        finalizar_execucao(execucao)
        raise
    return {"mensagem": tr('pipeline.iniciado'), "modo_curadoria": data.modo_curadoria}


@router.get("/relatorios-curadoria/{nome}")
def obter_relatorio_curadoria(nome: str):
    if not re.fullmatch(r"[0-9a-f]{32}\.json", nome):
        raise HTTPException(status_code=404, detail=tr('galeria.relatorio_ausente'))
    caminho = REPORT_DIR / nome
    if not caminho.is_file():
        raise HTTPException(status_code=404, detail=tr('galeria.relatorio_ausente'))
    return FileResponse(caminho, media_type="application/json", filename=nome)

@router.post("/gerar-preview")
def disparar_geracao_preview(data: PipelineRequest, background_tasks: BackgroundTasks):
    """Gera o preview do estúdio de forma isolada; reaproveita o preview já gerado do mesmo vídeo.

    Erros inesperados seguem para o tratador do app (main.py): frase clara na tela, traceback no log.
    """
    if not data.entrada:
        raise HTTPException(status_code=400, detail=tr('preview.entrada_invalida'))

    chave_vod = obter_chave_unica(data.entrada)
    nome_arquivo = f"preview_{chave_vod}.mp4"
    os.makedirs(PASTA_TEMP, exist_ok=True)
    caminho_completo = os.path.join(PASTA_TEMP, nome_arquivo)

    if os.path.exists(caminho_completo) and os.path.getsize(caminho_completo) > 0:
        registro_log.atividade('pipeline', f"[Estúdio] Preview já existe para a chave: {chave_vod}")
        return {
            "status": "sucesso",
            "mensagem": tr('preview.cache'),
            "preview_url": f"/temp_clip_cache/{nome_arquivo}"
        }

    registro_log.atividade('pipeline', f"[Estúdio] Gerando o preview para a chave: {chave_vod}")
    with preview_lock:
        if nome_arquivo not in previews_ativos:
            previews_erros.pop(nome_arquivo, None)
            previews_ativos.add(nome_arquivo)
            background_tasks.add_task(executar_preview, data.entrada, nome_arquivo)

    return {
        "status": "processando",
        "mensagem": tr('preview.iniciado'),
        "preview_url": f"/temp_clip_cache/{nome_arquivo}"
    }

@router.post("/stop-pipeline")
def stop_pipeline():
    solicitado = solicitar_cancelamento()
    return {"status": "cancelando" if solicitado else "ocioso",
            "mensagem": tr('pipeline.cancelamento') if solicitado else tr('pipeline.nada_ativo')}

@router.get("/status")
def obter_status():
    with estado_lock:
        if estado_pipeline["executando"]:
            estado_pipeline["tempo_decorrido"] = formatar_tempo(time.time() - estado_pipeline["tempo_inicio"])
        return {**estado_pipeline, "videos": list(estado_pipeline["videos"])}

@router.get("/studio-config")
def get_studio_config():
    return carregar_config_estudio()

@router.post("/studio-config")
def save_studio_config(config: StudioConfigRequest):
    novo_config = config.model_dump()
    novo_config["enquadramento_feito"] = True
    try:
        salvar_config_estudio(novo_config)
    except OSError as erro:
        registro_log.aviso('arquivos', f"Enquadramento não salvo: {erro}")
        raise HTTPException(status_code=500, detail=tr('estudio.nao_salvo', erro=erro.strerror or erro)) from erro
    with estado_lock:
        estado_pipeline["enquadramento_feito"] = True
    return {"mensagem": tr('estudio.salvo')}

def _midia_do_editor(url):
    """Arquivo local por trás da URL de mídia do editor; só aceita as duas origens conhecidas."""
    from pathlib import Path
    from urllib.parse import urlparse
    from core import review
    caminho = urlparse(url).path
    if m := re.fullmatch(r'/temp_clip_cache/([\w.\-]+)', caminho):
        arquivo = (Path(PASTA_TEMP) / m.group(1)).resolve()
        if arquivo.parent != Path(PASTA_TEMP).resolve():
            return None
        return arquivo
    if m := re.fullmatch(r'/api/revisao/clips/([0-9a-f]{32})/original', caminho):
        return review.pasta(m.group(1)) / 'original.mp4'
    return None


#: Análise de rostos das mídias do editor, por arquivo e data de modificação: ajustar as áreas
#: só recalcula os quadros. Guarda as últimas poucas. Cada mídia tem o próprio lock: a análise de
#: um vídeo não segura a de outro, e pedidos do mesmo vídeo esperam a mesma análise sem repeti-la.
_analises = {}
_analises_lock = threading.Lock()


def _registro_da_midia(arquivo):
    """(registro da mídia, número deste pedido). O número diz se um pedido mais novo já chegou."""
    chave = (str(arquivo), arquivo.stat().st_mtime_ns)
    with _analises_lock:
        registro = _analises.get(chave)
        if registro is None:
            while len(_analises) >= 4:
                _analises.pop(next(iter(_analises)))
            registro = _analises[chave] = {'lock': threading.Lock(), 'resultado': None, 'pedidos': 0}
        registro['pedidos'] += 1
        return registro, registro['pedidos']


def _analise_da_midia(registro, arquivo):
    import subprocess
    from core import planos
    from core.execution import executar_comando
    with registro['lock']:
        if registro['resultado'] is not None:
            return registro['resultado']
        rodar = lambda comando, binario=False: executar_comando(  # noqa: E731
            comando, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=not binario, timeout=300)
        from core.pipeline import ENTRADAS_DIMENSOES, dimensoes_exibidas
        sonda = rodar(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                       f'{ENTRADAS_DIMENSOES}:format=duration', '-of', 'json', str(arquivo)])
        info = json.loads(sonda.stdout or '{}')
        largura, altura = dimensoes_exibidas((info.get('streams') or [{}])[0])
        duracao = float((info.get('format') or {}).get('duration') or 0)
        memo = {}
        trocas_tela = planos.trocas(arquivo, rodar)
        cenas = planos.amostrar(arquivo, duracao, rodar, largura, altura, memo=memo, trocas_tela=trocas_tela)
        registro['resultado'] = {'largura': largura, 'altura': altura, 'duracao': duracao, 'cenas': cenas,
                                 'memo': memo, 'trocas_tela': trocas_tela, 'rodar': rodar}
        return registro['resultado']


#: A falha do detector de rostos vai para o log uma vez por sessão: cada ajuste do quadro pede a prévia de novo.
_rostos_falha_registrada = False


@router.post("/studio/planos-preview")
def planos_preview(pedido: PlanosPreviewRequest):
    """Planos do vídeo do editor como o Podcast automático vai montá-los, com os quadros em %.

    Mesma análise e mesmas contas do render: a prévia mostra o que vai sair no corte. Se o detector de
    rostos não funcionar nesta máquina, a prévia avisa numa frase clara; o render segue com o layout fixo.
    """
    global _rostos_falha_registrada
    from core.execution import PipelineCancelado
    try:
        return _planos_preview(pedido)
    except (HTTPException, PipelineCancelado):
        raise
    except Exception as erro:  # noqa: BLE001 - detector, onnxruntime ou quadro do vídeo
        if not _rostos_falha_registrada:
            _rostos_falha_registrada = True
            registro_log.erro('rostos', 'Prévia do estúdio sem análise de rostos.', erro)
        raise HTTPException(status_code=503, detail=tr('estudio.rostos_indisponivel')) from erro


def _planos_preview(pedido):
    from core import planos, webcam
    from core.composition import quadros_do_plano
    try:
        arquivo = _midia_do_editor(pedido.midia)
    except ValueError:
        arquivo = None
    if arquivo is None or not arquivo.is_file():
        raise HTTPException(status_code=400, detail=tr('estudio.previa_midia'))
    registro, numero = _registro_da_midia(arquivo)
    analise_midia = _analise_da_midia(registro, arquivo)
    largura, altura, cenas = analise_midia['largura'], analise_midia['altura'], analise_midia['cenas']
    if not largura or not altura:
        raise HTTPException(status_code=400, detail=tr('estudio.previa_midia'))
    config = {campo: getattr(pedido, campo).model_dump() for campo in ('crop_esquerda', 'crop_direita', 'crop_webcam')
              if getattr(pedido, campo) is not None}

    def em_porcentagem(quadro):
        w, h, x, y = quadro
        return {'x': x / largura * 100, 'y': y / altura * 100, 'width': w / largura * 100, 'height': h / altura * 100}
    if pedido.layout_estudio in ('webcam', 'react'):
        # Cada cena: webcam (o quadro desenhado ou onde foi reencontrada), close ou só conteúdo. As
        # trocas também valem dentro do quadro (a webcam que liga ou some com o jogo rolando).
        from core.composition import area_do_close
        caixa = webcam._caixa(config)
        if caixa:
            with registro['lock']:
                # Arrastar o quadro manda um pedido por ajuste e a interface só espera o último: um pedido
                # já superado sai sem rodar o FFmpeg, em vez de formar fila na frente do mais novo.
                if numero != registro['pedidos']:
                    raise HTTPException(status_code=409, detail=tr('estudio.previa_superada'))
                cenas = planos.amostrar(arquivo, analise_midia['duracao'], analise_midia['rodar'], largura, altura,
                                        regiao=caixa, memo=analise_midia['memo'], trocas_tela=analise_midia['trocas_tela'])

        def quadros_webcam(perfil, dados):
            if perfil == 'webcam':
                return {'webcam': {'x': dados['x'], 'y': dados['y'], 'width': dados['w'], 'height': dados['h']}}
            if perfil == 'close':
                return {'centro': em_porcentagem(area_do_close(dados['rosto'], largura, altura))}
            return {}

        def foco_conteudo(perfil, dados):
            # Centro do rosto do conteúdo na cena (em % da tela): a moldura do corte vertical vai até ele.
            if perfil == 'webcam' and dados.get('foco_conteudo') is not None:
                return dados['foco_conteudo'] * 100
            if perfil == 'conteudo' and dados:
                return dados['rosto']['cx'] * 100
            return None
        return {'planos': [{'inicio': inicio, 'fim': fim, 'layout': 'webcam', 'perfil': perfil, 'movida': movida,
                            'quadros': quadros_webcam(perfil, dados), 'foco_conteudo': foco_conteudo(perfil, dados)}
                           for inicio, fim, perfil, dados, movida in webcam.quadros_por_cena({'modo_estudio_ativo': True, 'layout_estudio': pedido.layout_estudio, **config}, cenas)]}
    analise = planos.decidir_planos(cenas)

    return {'planos': [{'inicio': inicio, 'fim': fim, 'perfil': perfil,
                        'quadros': {nome: em_porcentagem(q) for nome, q in
                                    quadros_do_plano(config, perfil, enquadramento, largura, altura).items()}}
                       for inicio, fim, perfil, enquadramento in analise or []]}


@router.get("/studio/frame-base")
def get_frame_base(entrada: str = Query(None)):
    """Busca o arquivo de vídeo real correspondente à VOD/link atual na pasta temp."""
    try:
        os.makedirs(PASTA_TEMP, exist_ok=True)
        
        # 1. Se NÃO há entrada ou está vazia, retorna diretamente a logo estática
        if not entrada or not entrada.strip():
            return JSONResponse(content={"url": "/serial-healer.png", "tipo": "estatico"})
        
        # 2. Busca estritamente o preview correspondente a ESTE link exato
        chave_vod = obter_chave_unica(entrada)
        nome_especifico = f"preview_{chave_vod}.mp4"
        caminho_especifico = os.path.join(PASTA_TEMP, nome_especifico)
        
        if os.path.exists(caminho_especifico) and os.path.getsize(caminho_especifico) > 0:
            return JSONResponse(content={
                "url": f"/temp_clip_cache/{nome_especifico}",
                "tipo": "video_real"
            })
        
        # 3. A geração falhou: o estúdio para de esperar e mostra o motivo.
        if nome_especifico in previews_erros and nome_especifico not in previews_ativos:
            return JSONResponse(content={"url": "/serial-healer.png", "tipo": "erro",
                                         "mensagem": previews_erros[nome_especifico]})

        # 4. Ainda sendo gerado: o estúdio continua esperando. Uma VOD longa pode passar de alguns
        # minutos (várias tentativas, cada uma com o vigia de travamento), e a geração sempre termina.
        with preview_lock:
            gerando = nome_especifico in previews_ativos
        if gerando:
            return JSONResponse(content={"url": "/serial-healer.png", "tipo": "processando"})

        # 5. Nada sendo gerado e nenhum preview pronto: a logo estática.
        return JSONResponse(content={"url": "/serial-healer.png", "tipo": "estatico"})
        
    except Exception as e:
        # Sem preview a interface mostra a logo; o motivo fica no log para diagnóstico.
        registro_log.aviso('arquivos', f"Estúdio: falha ao localizar o preview: {e}")
        return JSONResponse(content={"url": "/serial-healer.png", "tipo": "estatico"})

@router.get("/clips")
def listar_clips():
    """Cortes salvos na pasta, com a curadoria de cada um (quando houver)."""
    clips = []
    if os.path.exists(PASTA_DESTINO):
        for f in sorted(os.listdir(PASTA_DESTINO), key=chave_corte):
            if f.endswith(".mp4"):
                curadoria = None
                try:
                    with open(os.path.join(PASTA_DESTINO, f + ".json"), encoding="utf-8") as arquivo:
                        curadoria = json.load(arquivo)
                except (OSError, ValueError):
                    pass
                clips.append({
                    "nome": f,
                    "url": f"/videos/{f}",
                    "curadoria": curadoria,
                })
    return {"clips": clips}


def _nomes_de_cortes(videos):
    """Nomes de arquivo dos cortes pedidos (sem repetição); 400 se algum não for um corte da galeria.

    Exportar e excluir usam a mesma regra: só ``.mp4`` dentro da pasta de cortes, sem caminho.
    """
    nomes = list(dict.fromkeys(os.path.basename(p) for p in videos))
    if any(not n.lower().endswith('.mp4') or ':' in n or n in ('.', '..') for n in nomes):
        raise HTTPException(status_code=400, detail=tr('galeria.nome_invalido'))
    return nomes


def _copiar_sem_cortar(origem, destino):
    """Copia para um arquivo temporário ao lado do destino e só então troca.

    Uma falha no meio (disco cheio, cópia anterior aberta em outro programa) nunca deixa um vídeo
    pela metade em Exportados, que é de onde o usuário envia para as redes.
    """
    temporario = f"{destino}.{uuid.uuid4().hex}.parcial"
    try:
        shutil.copy2(origem, temporario)
        os.replace(temporario, destino)
    finally:
        try:
            os.unlink(temporario)
        except FileNotFoundError:
            pass
        except OSError as erro:
            registro_log.aviso('arquivos', f"Exportar: temporário não removido: {temporario} ({erro})")


@router.post("/exportar-selecionados")
def exportar_selecionados(payload: ExportRequest):
    """Copia os cortes marcados para Cortes_Exportados, um a um.

    Exportar de novo substitui a cópia anterior: é assim que uma correção feita na Revisão chega aos
    exportados. Cada corte tem o próprio resultado; uma falha não interrompe os outros.
    """
    nomes = _nomes_de_cortes(payload.videos)
    exportados, atualizados, falhas = [], [], []
    os.makedirs(PASTA_EXPORTADOS, exist_ok=True)
    for nome in nomes:
        origem = os.path.join(PASTA_DESTINO, nome)
        destino = os.path.join(PASTA_EXPORTADOS, nome)
        if not os.path.isfile(origem):
            registro_log.aviso('arquivos', f"Corte não encontrado para exportar: {origem}")
            falhas.append({"nome": nome, "motivo": tr('galeria.nao_encontrado')})
            continue
        ja_existia = os.path.exists(destino)
        try:
            _copiar_sem_cortar(origem, destino)
        except PermissionError:
            falhas.append({"nome": nome, "motivo": tr('galeria.exportar_em_uso')})
            continue
        except OSError as erro:
            registro_log.aviso('arquivos', f"Falha ao exportar {nome}: {erro}")
            falhas.append({"nome": nome, "motivo": tr('galeria.exportar_falhou', erro=erro.strerror or erro)})
            continue
        exportados.append(nome)
        if ja_existia:
            atualizados.append(nome)
    return {
        "mensagem": tr('galeria.exportados', total=len(exportados))
                    + (tr('galeria.exportados_atualizados', atualizados=len(atualizados)) if atualizados else '')
                    + (tr('galeria.exportados_falhas', falhas=len(falhas)) if falhas else ''),
        "pasta_destino": PASTA_EXPORTADOS,
        "arquivos": exportados,
        "atualizados": atualizados,
        "falhas": falhas,
    }

@router.post("/abrir-pasta-exportados")
def abrir_pasta_exportados(request: Request):
    """Abre a pasta segura de exportação no Explorador de Arquivos."""
    exigir_pedido_local(request)
    if os.name != 'nt':
        raise HTTPException(503, tr('pasta.windows'))
    try:
        os.makedirs(PASTA_EXPORTADOS, exist_ok=True)
        os.startfile(PASTA_EXPORTADOS)
    except OSError as erro:
        raise HTTPException(503, tr('pasta.falhou', erro=erro)) from erro
    return {"pasta": PASTA_EXPORTADOS}

@router.post("/deletar-selecionados")
def deletar_selecionados(payload: ExportRequest):
    """Repete bloqueios por lote, com espera limitada para toda a requisicao."""
    pendentes = _nomes_de_cortes(payload.videos)
    apagados, ausentes, falhas, avisos = [], [], [], []
    for tentativa in range(5):
        bloqueados = []
        for nome in pendentes:
            caminho = os.path.join(PASTA_DESTINO, nome)
            try:
                os.unlink(caminho)
            except FileNotFoundError:
                ausentes.append(nome)
                continue
            except PermissionError:
                if tentativa < 4:
                    bloqueados.append(nome)
                else:
                    falhas.append({"nome": nome, "motivo": tr('galeria.em_uso')})
                continue
            except OSError as erro:
                falhas.append({"nome": nome, "motivo": str(erro)})
                continue
            apagados.append(nome)
            try:
                os.unlink(caminho + '.json')
            except FileNotFoundError:
                pass
            except OSError:
                avisos.append({"nome": nome, "motivo": tr('galeria.metadados')})
            publicacao.remover(nome)
        pendentes = bloqueados
        if not pendentes:
            break
        time.sleep(0.3)
    return {"mensagem": tr('galeria.excluidos', apagados=len(apagados), falhas=len(falhas), ausentes=len(ausentes)),
            "arquivos": apagados, "ausentes": ausentes, "falhas": falhas, "avisos": avisos}
