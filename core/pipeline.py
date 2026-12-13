import os
import re
import hashlib
from core.textos import tr
import time
import json
import subprocess
import tempfile
import uuid
import math
from urllib.parse import urlsplit
import yt_dlp
from core.plataformas import limpar_entrada, plataforma

from core.config import (
    PASTA_TEMP, PASTA_DESTINO,
    estado_pipeline, estado_lock, atualizar_estado,
    carregar_config_estudio, formatar_tempo
)
from core.branding import snapshot as snapshot_marca, filtro_marca, config_legenda
from core.downloader import obter_url_direta_cdn, obter_fontes_cdn, extrair_info, recusar_live, eh_bloqueio_youtube
from core.context_pipeline import preparar_cortes_contextuais, REPORT_DIR
from core.transcription import salvar_json
from core.subtitles import filtro_legenda, escrever_legenda, linha_titulo
from core.composition import compor_video, posicao_da_legenda, modo_podcast, trechos_sem_divisao
from core.planos import segmentos_do_corte
from core.review import guardar as guardar_base_revisao
from core.curation_status import verificar_ollama, mensagem_conclusao
from core.encoders import renderizar, medir_volume, args_audio
from core.ia import modelo as modelo_ia
from core.erros import ErroEsperado, ErroFFmpeg
from core import cores, registro
from core.audio import medir_duracao
from core.disco import conferir_espaco, eh_disco_cheio
from core.energia import manter_acordado

from core.execution import (
    executar_comando, reservar_execucao, finalizar_execucao, PipelineCancelado, tem_trilha,
    vigiar_avanco, SemAvanco, ConexaoTravada,
)

def limpar_url_youtube(url: str) -> str:
    """Remove parâmetros de playlist/rádio da URL do YouTube, mantendo apenas o ID do vídeo."""
    if not isinstance(url, str):
        return str(url or "")
    url = url.strip()
    if not url or plataforma(url) != 'youtube':
        return url
    try:
        parsed = urlsplit(url)
        if parsed.query:
            params = [part for part in parsed.query.split("&") if part.startswith("v=")]
            if params:
                return f"https://www.youtube.com/watch?{params[0]}"
    except ValueError:
        pass
    return url

#: Maior altura buscada para os cortes: acima disso o download pesa mais e o corte vertical não ganha nada.
ALTURA_MAXIMA_VIDEO = 1080


def url_do_video(info):
    """URL de um formato com imagem (o maior até 1080p), ou None se a fonte só liberou áudio.

    O 'url' do topo é o formato que o yt-dlp achou melhor, que pode ser só áudio quando o YouTube
    restringe a conexão (VPN, CGNAT, muitos acessos): o corte sairia sem imagem.
    """
    candidatos = [f for f in (info, *(info.get('requested_formats') or []), *(info.get('formats') or []))
                  if f.get('url') and f.get('vcodec') not in (None, 'none') and f.get('ext') != 'mhtml']
    if not candidatos:
        return None
    ate_maximo = [f for f in candidatos if (f.get('height') or 0) <= ALTURA_MAXIMA_VIDEO] or candidatos
    return max(ate_maximo, key=lambda f: (f.get('height') or 0, f.get('tbr') or 0))['url']


def obter_stream_youtube(url_limpa):
    """Link do vídeo do YouTube para os cortes; o áudio da análise é baixado à parte (preparar_origem_youtube)."""
    ydl_opts_url = {
        'quiet': True,
        'no_warnings': True,
        'skip_download': True,
    }

    info = extrair_info(ydl_opts_url, url_limpa)
    if 'entries' in info:
        info = info['entries'][0]
    recusar_live(info)

    video_streaming_url = url_do_video(info)
    if not video_streaming_url:
        raise ValueError(tr('link.so_audio'))
    return video_streaming_url


def preparar_origem_youtube(entrada: str, pasta_temp: str, execucao=None):
    """Baixa apenas o áudio rapidamente para análise e obtém a URL de streaming do vídeo para cortes sob demanda."""
    url_limpa = limpar_url_youtube(entrada)
    caminho_audio_local = None
    
    registro.atividade('fonte', f"Baixando apenas o áudio do YouTube para análise rápida: {url_limpa}")
    
    # Mantém o áudio no formato original: sem baixar vídeo nem recodificar para M4A. Sem um formato só
    # de áudio (conexões restritas oferecem só áudio e vídeo juntos), aceita o melhor formato completo.
    # O áudio é pequeno (cerca de 1 MB por minuto em opus): o download leva segundos.
    ydl_opts_audio = {
        'outtmpl': os.path.join(pasta_temp, 'origem.%(ext)s'),
        'format': 'bestaudio/best',
        'noplaylist': True,
        'socket_timeout': 15,
        # Quedas de rede passageiras: o yt-dlp tenta de novo do ponto em que parou.
        'retries': 5,
        'fragment_retries': 5,
        'quiet': True,
        'no_warnings': True,
        # A barra de progresso do yt-dlp iria para o desktop.log; a tela já recebe o progresso pelo hook.
        'noprogress': True,
    }

    def progresso(dados):
        if execucao:
            execucao.verificar()
        total = dados.get('total_bytes') or dados.get('total_bytes_estimate')
        pct = min(100, int(100 * dados.get('downloaded_bytes', 0) / total)) if total else 0
        atualizar_estado(tr('status.baixando_audio_youtube', pct=pct), 1, 10)

    ydl_opts_audio['progress_hooks'] = [progresso]
    
    if execucao:
        execucao.verificar()

    try:
        # Antes do download: recusa lives, que nunca terminariam de baixar.
        video_streaming_url = obter_stream_youtube(url_limpa)
        atualizar_estado(tr('status.baixando_audio_youtube', pct=0), 1, 10)
        with yt_dlp.YoutubeDL(ydl_opts_audio) as ydl:
            ydl.download([url_limpa])

        if execucao:
            execucao.verificar()

        # A extensão é escolhida pelo yt-dlp; arquivos parciais não são aceitos.
        for f in os.listdir(pasta_temp):
            nome, extensao = os.path.splitext(f)
            if nome == 'origem' and extensao in ('.webm', '.m4a', '.mp4', '.ogg', '.opus', '.mp3', '.aac'):
                candidato = os.path.join(pasta_temp, f)
                if os.path.isfile(candidato) and os.path.getsize(candidato) > 0:
                    caminho_audio_local = candidato
                    break

        if execucao:
            execucao.verificar()
        if caminho_audio_local is None:
            raise FileNotFoundError(tr('link.youtube_sem_audio'))
        return caminho_audio_local, video_streaming_url
    except Exception as e:
        if execucao:
            execucao.verificar()
        # Bloqueio da rede pelo YouTube: a frase própria, sem o prefixo técnico e sem insistir.
        if eh_bloqueio_youtube(e):
            raise ErroEsperado(tr('link.youtube_bloqueado'), categoria='fonte') from e
        # Falha da plataforma, da rede ou do disco: frase clara, sem traceback. Outra coisa (um bug)
        # segue com a causa encadeada, para o traceback no errors.log apontar onde foi.
        if type(e).__module__.startswith('yt_dlp') or isinstance(e, (OSError, ValueError)):
            raise ErroEsperado(tr('link.youtube_falhou', erro=str(e)), categoria='fonte') from e
        raise RuntimeError(tr('link.youtube_falhou', erro=str(e))) from e

#: O que o ffprobe precisa mostrar para ``dimensoes_exibidas``: tamanho e rotação (a marca nova e a antiga).
ENTRADAS_DIMENSOES = 'stream=width,height:stream_side_data=rotation:stream_tags=rotate'


def dimensoes_exibidas(fluxo):
    """(largura, altura) do vídeo como o FFmpeg entrega os quadros, a partir do fluxo do ffprobe.

    Celular gravado em pé costuma guardar o arquivo deitado (1920x1080) com uma marca de rotação de 90°;
    o FFmpeg gira na decodificação e os quadros chegam 1080x1920. Sem considerar a marca, o Estúdio monta
    o enquadramento para a orientação errada.
    """
    largura, altura = int(fluxo.get('width') or 0), int(fluxo.get('height') or 0)
    rotacao = next((d.get('rotation') for d in fluxo.get('side_data_list') or [] if 'rotation' in d),
                   (fluxo.get('tags') or {}).get('rotate', 0))
    try:
        girado = round(float(rotacao)) % 180 == 90
    except (TypeError, ValueError):
        girado = False
    return (altura, largura) if girado else (largura, altura)


def obter_dimensoes_video(caminho_ou_url, execucao=None):
    """Largura e altura do vídeo como os quadros chegam ao FFmpeg (já com a rotação do celular)."""
    try:
        cmd = [
            "ffprobe", "-v", "error", "-select_streams", "v:0",
            "-show_entries", ENTRADAS_DIMENSOES, "-of", "json", caminho_ou_url
        ]
        res = executar_comando(cmd, execucao=execucao, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=8)
        if res.returncode == 0:
            largura, altura = dimensoes_exibidas(json.loads(res.stdout)["streams"][0])
            if largura and altura:
                return largura, altura
    except Exception as e:
        if execucao:
            execucao.verificar()
        registro.aviso('ffmpeg', f"Não foi possível medir a resolução com o ffprobe ({e}); usando 1920x1080.")
    return 1920, 1080

def _preparar_fontes(entrada, modo_curadoria, pasta_temp, execucao):
    """(áudio da análise, vídeo dos cortes) pela origem: YouTube, Twitch/Kick ou arquivo local.

    No modo manual, um arquivo sem áudio é aceito: os trechos já vêm marcados e o corte sai com
    uma faixa de silêncio (vídeo de celular às vezes vem mudo).
    """
    origem = plataforma(entrada)
    if origem != 'arquivo':
        if origem == 'youtube':
            audio_analise_path, video_corte_fonte = preparar_origem_youtube(entrada, pasta_temp, execucao)
            registro.atividade('fonte', "Fontes de áudio e vídeo do YouTube preparadas.")
        else:
            audio_analise_path, video_corte_fonte = obter_fontes_cdn(entrada)
            registro.atividade('fonte', "Link CDN da Twitch/Kick obtido com sucesso."
                  + (" Análise usará só o áudio." if audio_analise_path != video_corte_fonte else ""))
    else:
        video_corte_fonte = arquivo_local(entrada)
        audio_analise_path = video_corte_fonte
        registro.atividade('fonte', f"Usando o arquivo local: {video_corte_fonte}")
        # Sem fala não há transcrição nem curadoria: avisa já, em vez de um erro do FFmpeg depois.
        if modo_curadoria != 'manual' and not tem_audio(video_corte_fonte, execucao):
            raise RuntimeError(tr('pipeline.arquivo_sem_audio'))
    return audio_analise_path, video_corte_fonte


def _resolvedor_de_links(entrada, modo_curadoria):
    """Função que pede links novos à plataforma (os de CDN vencem durante análises longas); None se local."""
    origem = plataforma(entrada)
    if origem == 'arquivo':
        return None
    if origem == 'youtube':
        # Renova só o vídeo: renovar_fontes preserva o áudio local já baixado.
        return lambda: obter_stream_youtube(limpar_url_youtube(entrada))
    return lambda: obter_fontes_cdn(entrada)


def _renderizar_corte(idx, corte, *, pasta_temp, timestamp_sessao, config_estudio, marca, estilo, opcoes_legenda=None,
                      orig_w, orig_h, execucao):
    """Legenda, layout, marca e áudio de um corte; renderiza, valida e publica. Devolve o endereço do vídeo."""
    output_video = os.path.abspath(os.path.join(pasta_temp, f"corte_{timestamp_sessao}_{idx+1}.mp4"))

    srt_param = ""
    srt_path = None
    # Podcast automático: perfil 1 ou 2 em cada plano, pelos rostos que aparecem nele.
    # Webcam + conteúdo: o quadro da webcam acompanha o rosto se ela mudar de lugar.
    segmentos = segmentos_do_corte(config_estudio, corte['trecho_path'], corte['duracao'],
        lambda comando, binario=False: executar_comando(comando, execucao=execucao, stdout=subprocess.PIPE,
                                                        stderr=subprocess.PIPE, text=not binario),
        orig_w, orig_h)
    if segmentos and modo_podcast(config_estudio):
        registro.atividade('rostos', f"[Podcast] Corte {idx+1}: " + ', '.join(
            f"{s[0]:.1f}-{s[1]:.1f}s {'aberto' if s[2] == 'dividido' else 'close'}" for s in segmentos))
    elif segmentos:
        registro.atividade('rostos', f"[Webcam] Corte {idx+1}: " + ', '.join(
            f"{s[0]:.1f}-{s[1]:.1f}s " + {'webcam': 'webcam', 'close': 'close (tela cheia)', 'conteudo': 'só conteúdo'}[s[2]]
            for s in segmentos))
    opcoes_legenda = opcoes_legenda or {}
    # "Sem legenda" na Marca do Canal: o corte sai sem legenda queimada. O título (se ligado e o
    # corte tiver um) vai no mesmo arquivo, com ou sem a legenda.
    com_legenda = bool(corte['palavras']) and opcoes_legenda.get('mostrar_legenda', True)
    titulo = linha_titulo((corte.get('curadoria') or {}).get('titulo'), corte['duracao'], opcoes_legenda)
    if com_legenda or titulo:
        srt_path = os.path.abspath(os.path.join(pasta_temp, f"legenda_corte_{idx+1}.ass"))
        try:
            escrever_legenda(srt_path, corte['palavras'] if com_legenda else [], estilo, centro=posicao_da_legenda(
                config_estudio, segmentos, opcoes_legenda.get('posicao_legenda', 'automatica'),
                opcoes_legenda.get('altura_legenda', 50)), titulo=titulo)

            srt_param = filtro_legenda(srt_path, opcoes_legenda)
        except Exception as e:
            registro.erro('pipeline', f"Legenda do corte {idx+1} não gerada; o corte sai sem legenda.", e)

    filtro, altura_webcam = compor_video(config_estudio, orig_w, orig_h, srt_param, segmentos)
    map_args = ["-filter_complex", filtro, "-map", "[v_final]", "-map", "0:a"]

    entradas_render = ["ffmpeg", "-y", "-i", corte['trecho_path']]
    if marca:
        entradas_render += ["-i", marca['arquivo']]
        filtro += ';' + filtro_marca(marca, altura_webcam, topo=modo_podcast(config_estudio),
                                     sem_divisao=trechos_sem_divisao(config_estudio, segmentos))
        map_args = ["-filter_complex", filtro, "-map", "[v_marca]", "-map", "0:a"]

    def tentativa(nome):
        with estado_lock:
            estado_pipeline['encoder_tentativa'] = nome

    medida = medir_volume(corte['trecho_path'], lambda comando: executar_comando(
        comando, execucao=execucao, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True))
    audio_final = args_audio(medida)
    nome_encoder, res_render = renderizar(
        lambda codec: entradas_render + map_args + codec + audio_final + [output_video],
        lambda comando: executar_comando(comando, execucao=execucao, stdout=subprocess.PIPE,
                                         stderr=subprocess.PIPE, text=True),
        f'[Render] Corte {idx+1}', ao_tentar=tentativa)
    with estado_lock:
        estado_pipeline['encoder_tentativa'] = None
        if nome_encoder:
            estado_pipeline['encoder'] = nome_encoder
    if nome_encoder is None:
        raise ErroFFmpeg(tr('ffmpeg.renderizar', numero=idx+1), res_render.stderr)
    validar_video(output_video, execucao)
    execucao.verificar()
    guardar_base_revisao(corte, os.path.basename(output_video), config_estudio, marca, orig_w, orig_h, timestamp_sessao,
                        execucao=execucao)
    os.replace(output_video, os.path.join(PASTA_DESTINO, os.path.basename(output_video)))
    if "curadoria" in corte:
        salvar_json(os.path.join(PASTA_DESTINO, os.path.basename(output_video) + ".json"), corte["curadoria"])
    return f"/videos/corte_{timestamp_sessao}_{idx+1}.mp4"


def _fechar_relatorio(tempos, execucao, detalhe_erro):
    """Publica os tempos por etapa e grava no relatório da curadoria os vídeos e o resultado da execução."""
    with estado_lock:
        estado_pipeline["tempos_etapas"] = {k: round(v, 2) for k, v in tempos.items()}
        relatorio_url = estado_pipeline.get("relatorio_curadoria")
        # Cópia do que vai para o relatório: o arquivo é gravado fora do lock.
        final = dict(tempos_etapas=estado_pipeline["tempos_etapas"], videos=list(estado_pipeline["videos"]),
                     status=estado_pipeline["status"])
    if relatorio_url:
        caminho_relatorio = REPORT_DIR / os.path.basename(relatorio_url)
        try:
            dados = json.loads(caminho_relatorio.read_text(encoding="utf-8"))
            dados.update(tempos_etapas=final["tempos_etapas"], videos=final["videos"],
                         resultado_pipeline="cancelado" if execucao.cancelamento.is_set() else final["status"])
            if detalhe_erro:
                dados.setdefault("erro_detalhe", detalhe_erro)
            salvar_json(caminho_relatorio, dados)
        except (OSError, ValueError) as erro_relatorio:
            registro.aviso('arquivos', f"Não foi possível atualizar os tempos do relatório: {erro_relatorio}")


def executar_pipeline_background(*args, **kwargs):
    # O pedido de "não suspender" vale só para a thread que o fez: por isso envolve a execução
    # inteira aqui, na mesma thread, e é retirado ao terminar, falhar ou ser cancelada.
    with manter_acordado():
        return _executar_pipeline(*args, **kwargs)


def _executar_pipeline(entrada: str, max_cortes: int, execucao=None, ignorar_inicio_segundos=600, modo_curadoria="picos", termos_jogo="", limite_amostras=40, idioma="pt", foco="", trechos=None, juntar=False):
    execucao = execucao or reservar_execucao()
    if execucao is None:
        raise RuntimeError(tr('pipeline.em_andamento'))
    temporarios = None
    detalhe_erro = None
    marco_etapa = time.monotonic()
    etapa_medida = "preparacao_origem"
    tempos = {}
    try:
        execucao.verificar()
        temporarios = tempfile.TemporaryDirectory(prefix="pipeline_", dir=PASTA_TEMP)
        pasta_temp = temporarios.name
        marca = snapshot_marca(pasta_temp)
        opcoes_legenda = config_legenda()  # fixadas no início: todos os cortes usam as mesmas escolhas
        estilo = opcoes_legenda['estilo_legenda']
        config_estudio = carregar_config_estudio()
        registro.atividade('pipeline', '[Marca] ' + ('Ativa nesta execução.' if marca else 'Desativada ou sem imagem nesta execução.'))
        entrada = limpar_entrada(entrada)
        if not entrada or not 1 <= max_cortes <= 50:
            raise ValueError(tr('pipeline.entrada_invalida'))
        # Antes de baixar ou transcrever: sem espaço, a execução falharia no meio, depois de muito tempo.
        conferir_espaco(PASTA_TEMP)
        if modo_curadoria == 'manual':
            # Trechos marcados à mão: a IA não escolhe nada, então o Ollama nem precisa estar aberto.
            registro.atividade('pipeline', f'[Manual] {len(trechos or [])} trecho(s) marcado(s); curadoria da IA desligada.')
        else:
            modelo_llm = modelo_ia()
            atualizar_estado(tr('status.verificando_ollama', modelo=modelo_llm), 1, 1)
            verificar_ollama(execucao, modelo_llm)
            registro.atividade('ia', f'[Curadoria] Ollama respondeu e {modelo_llm} está instalado. Iniciando preparação da mídia.')
        # Rascunhos existentes permanecem disponíveis até exclusão explícita.
        # -------------------------------------------------------------
        # PASSO 1: Obtenção inteligente (Áudio leve para YT / CDN / Local)
        # -------------------------------------------------------------
        emendas = None
        if juntar and modo_curadoria == 'manual' and trechos:
            # Juntar os trechos: a montagem vira a entrada, com um trecho só do começo ao fim; daqui em
            # diante tudo segue como no Meus trechos de sempre.
            from core import montagem
            montagem.conferir(trechos, entrada)
            atualizar_estado(tr('status.montando', total=len(trechos)), 1, 6)
            destino = os.path.join(pasta_temp, 'montagem.mp4')
            feita = montagem.montar(trechos, entrada, destino, executar_comando, execucao)
            registro.atividade('pipeline', f"[Montagem] {len(trechos)} trecho(s) de {len(montagem.fontes(trechos, entrada))} "
                               f"vídeo(s) juntados: {feita['duracao']:.1f}s, {feita['largura']}x{feita['altura']}.")
            entrada, trechos, emendas = destino, [{'inicio': 0.0, 'fim': feita['duracao']}], feita['emendas']
        atualizar_estado(tr('status.passo1'), 1, 10)
        audio_analise_path, video_corte_fonte = _preparar_fontes(entrada, modo_curadoria, pasta_temp, execucao)

        orig_w, orig_h = obter_dimensoes_video(video_corte_fonte, execucao)
        registro.atividade('pipeline', f"Resolução de origem detectada pelo pipeline: {orig_w}x{orig_h}")

        # -------------------------------------------------------------
        # PASSO 2: Mapeamento Inteligente, Transcrição e Curadoria
        # -------------------------------------------------------------
        atualizar_estado(tr('status.passo2'), 2, 30)
        
        tempos[etapa_medida] = time.monotonic() - marco_etapa
        marco_etapa = time.monotonic()
        etapa_medida = "analise_e_extracao"
        if modo_curadoria not in ("contexto", "hibrido", "picos", "manual") or (modo_curadoria == "manual" and not trechos):
            raise ValueError(tr('pipeline.modo_invalido'))
        # Os três modos usam a mesma curadoria: transcrevem (a fonte inteira ou
        # amostras), avaliam todos os trechos e escolhem os melhores pela nota.
        cortes_validados = preparar_cortes_contextuais(
            entrada, audio_analise_path, video_corte_fonte, pasta_temp,
            max_cortes, execucao, ignorar_inicio_segundos, termos_jogo,
            resolver_video=_resolvedor_de_links(entrada, modo_curadoria),
            modo=modo_curadoria, limite_amostras=limite_amostras, idioma=idioma, foco=foco, trechos=trechos,
        )

        total_validos = len(cortes_validados)
        registro.atividade('ia', f"Total de ganchos liberados para curadoria: {total_validos}")

        if total_validos == 0:
            raise ErroEsperado(tr('pipeline.sem_gancho'))

        # -------------------------------------------------------------
        # PASSO 3: Geração de Legendas SRT & Renderização Vertical
        # -------------------------------------------------------------
        tempos[etapa_medida] = time.monotonic() - marco_etapa
        marco_etapa = time.monotonic()
        etapa_medida = "renderizacao"
        timestamp_sessao = time.strftime("%Y%m%d_%H%M%S") + "_" + uuid.uuid4().hex[:8]
        videos_gerados = []

        for idx, corte in enumerate(cortes_validados):
            execucao.verificar()
            if emendas:
                corte['emendas'] = emendas
            pct = 50 + int(((idx + 1) / total_validos) * 45)
            atualizar_estado(tr('status.passo3', atual=idx+1, total=total_validos), 3, pct)
            
            videos_gerados.append(_renderizar_corte(
                idx, corte, pasta_temp=pasta_temp, timestamp_sessao=timestamp_sessao,
                config_estudio=config_estudio, marca=marca, estilo=estilo, opcoes_legenda=opcoes_legenda, orig_w=orig_w, orig_h=orig_h,
                execucao=execucao))

            with estado_lock:
                estado_pipeline["videos"] = list(videos_gerados)

        execucao.verificar()
        with estado_lock:
            estado_pipeline["tempo_total"] = formatar_tempo(time.time() - estado_pipeline["tempo_inicio"])
            resumo, tempo_total = estado_pipeline.get('resumo_curadoria'), estado_pipeline['tempo_total']
        atualizar_estado(mensagem_conclusao(resumo, tempo_total), 3, 100)

    except PipelineCancelado:
        pass
    except Exception as e:
        # Disco cheio no meio (Python, yt-dlp ou FFmpeg): uma frase só, com o que fazer; a causa técnica vai ao log.
        if not isinstance(e, ErroEsperado) and eh_disco_cheio(e):
            registro.aviso('arquivos', f"Disco cheio durante a execução: {e}")
            e = ErroEsperado(tr('disco.cheio'), categoria='arquivos')
        with estado_lock:
            inicio = estado_pipeline["tempo_inicio"]
            estado_pipeline["tempo_total"] = formatar_tempo(time.time() - inicio if inicio > 0 else 0)
            pct = estado_pipeline["progresso_pct"]
        # Erros esperados (link privado, arquivo movido) já têm frase clara; o traceback só ajuda nos outros.
        esperado = isinstance(e, (ErroFFmpeg, ConexaoTravada, FileNotFoundError, ValueError)) or type(e).__module__.startswith('yt_dlp')
        # Do FFmpeg, o fim da saída dele é o que explica a falha.
        detalhe = f"\n{e.detalhe[-1500:]}" if isinstance(e, ErroFFmpeg) and e.detalhe else ""
        if isinstance(e, ErroEsperado):
            # Desfecho conhecido (nenhum momento bom, a plataforma recusou): aviso de uma linha.
            registro.aviso(registro.categoria_de(e), f"Execução encerrada: {e}")
        else:
            registro.erro(registro.categoria_de(e), f"Execução interrompida: {e}{detalhe}", None if esperado else e)
        atualizar_estado(tr('status.erro', erro=str(e)), -1, pct)
        if isinstance(e, ErroFFmpeg):
            detalhe_erro = e.detalhe


    finally:
        tempos[etapa_medida] = time.monotonic() - marco_etapa
        _fechar_relatorio(tempos, execucao, detalhe_erro)
        try:
            if temporarios is not None:
                temporarios.cleanup()
        finally:
            finalizar_execucao(execucao)


def tem_audio(caminho, execucao=None):
    """True se o arquivo tem pelo menos uma trilha de áudio (ou se o ffprobe não souber dizer)."""
    return tem_trilha(caminho, 'a', execucao)


def validar_video(caminho, execucao=None, exigir_audio=True):
    resultado = executar_comando([
        "ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type",
        "-of", "json", caminho,
    ], execucao=execucao, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=15)
    if resultado.returncode != 0:
        raise RuntimeError(tr('pipeline.video_invalido', erro=resultado.stderr[-1000:]))
    dados = json.loads(resultado.stdout)
    tipos = {s.get("codec_type") for s in dados.get("streams", [])}
    duracao = float(dados.get("format", {}).get("duration", 0))
    exigidos = {"video", "audio"} if exigir_audio else {"video"}
    if not exigidos.issubset(tipos) or not math.isfinite(duracao) or duracao <= 0:
        raise RuntimeError(tr('pipeline.video_incompleto'))


def obter_chave_unica(entrada: str) -> str:
    """Extrai o ID da VOD da Twitch ou gera um hash único seguro para qualquer outro link ou arquivo."""
    # Igual à limpeza do pipeline: com ou sem aspas, o mesmo vídeo tem a mesma chave.
    entrada = limpar_entrada(entrada)
    if not entrada:
        return "default"
    
    # Tenta extrair o ID numérico de uma VOD da Twitch (ex: twitch.tv/videos/123456789)
    # MD5 só como nome de arquivo do preview, não como proteção.
    resumo = hashlib.md5(entrada.encode('utf-8'), usedforsecurity=False).hexdigest()
    if plataforma(entrada) == 'twitch':
        twitch_match = re.search(r"videos/(\d+)", entrada)
        identificador = twitch_match.group(1) if twitch_match else resumo
        # O sufixo muda junto com os pontos e a duração do preview: previews antigos não são reaproveitados.
        return f"twitch_{identificador}_6trechos"

    # Para outros links ou arquivos locais, o resumo MD5 do texto
    return resumo + "_6trechos"


def arquivo_local(entrada: str) -> str:
    """Caminho absoluto do vídeo escolhido no computador.

    Só o caminho exato: procurar o mesmo nome em outra pasta (como Downloads) abriria, sem
    avisar, outro vídeo quando o escolhido foi movido ou apagado.
    """
    if not os.path.isfile(entrada):
        raise FileNotFoundError(tr('pipeline.arquivo_ausente', entrada=entrada))
    return os.path.abspath(entrada)


#: Preview do estúdio: trechos de pontos distantes do VOD (em fração da duração), juntados.
#: Pontos distantes costumam pegar momentos e câmeras diferentes, o que aumenta a chance de um
#: podcast mostrar plano aberto e close para marcar as referências do modo automático (um trecho
#: seguido de 60 s mostrou plano aberto em só 63% dos casos medidos; com 3 trechos de 20 s um
#: podcast real ainda caiu só em closes). Entre 10% e 90%: longe da abertura e do encerramento.
PONTOS_PREVIEW = (.10, .26, .42, .58, .74, .90)
DURACAO_TRECHO_PREVIEW = 10
#: Sem duração conhecida (ou vídeo curto), um trecho único com o mesmo tempo total.
DURACAO_PREVIEW = len(PONTOS_PREVIEW) * DURACAO_TRECHO_PREVIEW
#: Preview sem nenhum avanço por esse tempo (s) é dado como travado (queda da CDN). Maior que o da
#: extração dos cortes: o comando de trechos abre seis pontos do VOD antes do primeiro progresso.
LIMITE_SEM_AVANCO_PREVIEW = 90


def _comando_preview_trechos(fonte, duracao, saida, filtro_cor=cores.OITO_BITS):
    """Um comando que corta os trechos nos pontos do VOD e junta só o vídeo (o editor roda mudo)."""
    comando = ["ffmpeg", "-y"]
    for ponto in PONTOS_PREVIEW:
        comando += ["-ss", f"{duracao * ponto:.3f}", "-t", str(DURACAO_TRECHO_PREVIEW), "-i", fonte]
    total = len(PONTOS_PREVIEW)
    filtro = ''.join(f'[{i}:v:0]' for i in range(total)) + f'concat=n={total}:v=1:a=0,{filtro_cor}[v]'
    return comando + ["-filter_complex", filtro, "-map", "[v]", "-c:v", "libx264", "-preset", "ultrafast", saida]


def gerar_preview_estudio(entrada: str, nome_arquivo: str = "preview.mp4", ao_falhar=None):
    """Gera o preview do estúdio; ``ao_falhar`` recebe o motivo quando não dá certo."""
    with tempfile.TemporaryDirectory(prefix="preview_job_", dir=PASTA_TEMP) as pasta_temp:
        return _gerar_preview(limpar_entrada(entrada), os.path.basename(nome_arquivo), pasta_temp, ao_falhar)


def arquivo_duracao(nome_preview):
    """Duração do vídeo medida pelo preview do estúdio, ao lado dele no cache temporário."""
    return os.path.join(PASTA_TEMP, f"{nome_preview}.duracao.json")


def _gerar_preview(entrada, nome_arquivo, pasta_temp, ao_falhar=None):
    """Extrai o preview do estúdio rapidamente sob demanda."""
    try:
        os.makedirs(PASTA_TEMP, exist_ok=True)
        
        origem = plataforma(entrada)
        if origem != 'arquivo':
            if origem == 'youtube':
                video_corte_fonte = obter_stream_youtube(limpar_url_youtube(entrada))
            else:
                video_corte_fonte = obter_url_direta_cdn(entrada)
        else:
            video_corte_fonte = arquivo_local(entrada)
        # Celular em 10 bits ou HDR: a prévia sai em SDR de 8 bits, como os cortes (core/cores.py).
        filtro_cor = cores.filtro_do_arquivo(video_corte_fonte) if origem == 'arquivo' else cores.OITO_BITS

        trecho_preview_mp4 = os.path.join(pasta_temp, nome_arquivo)
        registro.atividade('ffmpeg', f"[Preview Isolado] Extraindo {DURACAO_PREVIEW} segundos para: {nome_arquivo}...")

        cmd_preview = [
            "ffmpeg", "-y", "-ss", "00:01:00", "-i", video_corte_fonte,
            "-t", str(DURACAO_PREVIEW), "-vf", filtro_cor, "-c:v", "libx264", "-preset", "ultrafast",
            "-c:a", "aac", trecho_preview_mp4
        ]
            
        # A metade do vídeo quase sempre mostra a live em andamento, com a webcam: a
        # abertura (Starting Soon) varia de canal para canal e nenhum ponto fixo serve.
        # Sem duração conhecida, valem os pontos antigos (30 min na Twitch, 1 min nos demais).
        inicios = ("00:30:00",) if origem == 'twitch' else ("00:01:00", "0")
        duracao = medir_duracao(video_corte_fonte)
        if duracao:
            # A estimativa de tempo (core/estimativa.py) usa a duração sem precisar resolver o link de novo.
            try:
                salvar_json(arquivo_duracao(nome_arquivo), {'duracao': duracao})
            except OSError as erro:
                registro.aviso('arquivos', f"[Preview Isolado] Duração não guardada: {erro}")
        if duracao and duracao > 20:
            inicios = (f"{duracao / 2:.3f}",) + inicios
        tentativas = []
        # Com duração conhecida e VOD longo o bastante, primeiro os trechos espalhados.
        if duracao and duracao >= 4 * DURACAO_PREVIEW:
            tentativas.append(_comando_preview_trechos(video_corte_fonte, duracao, trecho_preview_mp4, filtro_cor))
        for inicio in inicios:
            comando = list(cmd_preview)
            comando[3] = inicio
            tentativas.append(comando)
        # Cada tentativa tem o próprio vigia: travou, o FFmpeg é encerrado e a próxima começa.
        # Sem ele, uma queda de rede prendia o preview para sempre, e com ele o fechar e o atualizar.
        progresso = os.path.join(pasta_temp, "progresso_preview.txt")
        for tentativa, comando in enumerate(tentativas):
            ultima = tentativa == len(tentativas) - 1
            try:
                if os.path.exists(progresso):
                    os.remove(progresso)
                executar_comando(comando[:1] + ["-nostats", "-progress", progresso] + comando[1:],
                                 stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
                                 monitor=vigiar_avanco(progresso, LIMITE_SEM_AVANCO_PREVIEW, "[Preview Isolado]"))
                validar_video(trecho_preview_mp4, exigir_audio=False)
                break
            except SemAvanco as parada:
                registro.aviso('ffmpeg', f"Preview do estúdio: {parada} (tentativa {tentativa + 1}/{len(tentativas)}).")
                if ultima:
                    raise RuntimeError(tr('preview.sem_avanco', segundos=LIMITE_SEM_AVANCO_PREVIEW)) from parada
            except (RuntimeError, subprocess.CalledProcessError):
                if ultima:
                    raise

        if os.path.exists(trecho_preview_mp4) and os.path.getsize(trecho_preview_mp4) > 0:
            registro.atividade('ffmpeg', f"[Preview Isolado] Gerado com sucesso: {nome_arquivo}")
            os.replace(trecho_preview_mp4, os.path.join(PASTA_TEMP, nome_arquivo))
            return True
            
        if ao_falhar:
            ao_falhar(tr('preview.nao_gerado'))
        return False
    except Exception as e:
        registro.aviso(registro.categoria_de(e), f"Preview do estúdio não gerado: {e}")
        if ao_falhar:
            ao_falhar(str(e))
        return False
