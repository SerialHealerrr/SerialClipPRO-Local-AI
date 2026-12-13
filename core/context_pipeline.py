"""Preparação dos cortes por contexto, sem alterar a composição visual final."""
from pathlib import Path
import subprocess
import uuid
from core.textos import tr
import time

from core.config import DATA_DIR, estado_pipeline, estado_lock, atualizar_estado
from core.execution import executar_comando, PipelineCancelado, tem_trilha, vigiar_avanco, SemAvanco
from core.transcription import transcrever_completo, salvar_json
from core.curation import analisar_contexto
from core.hybrid import transcrever_hibrido, estender_bordas
from core.curation_status import resumir_curadoria
from core.erros import ErroFFmpeg
from core import cores, registro
from core.plataformas import plataforma
from core.review_margin import MARGEM as MARGEM_REVISAO

REPORT_DIR = DATA_DIR / "relatorios_curadoria"
#: Modos que transcrevem amostras da fonte em vez da fonte inteira.
AMOSTRADOS = ("hibrido", "picos")
#: Extração sem nenhum avanço por esse tempo (s) é dada como travada. Uma queda de conexão com a CDN
#: (anti-cheat de jogo, troca de rede) deixa o FFmpeg esperando para sempre um dado que não vem.
LIMITE_SEM_AVANCO = 60
#: Tentativas por corte antes de desistir; cada uma baixa o trecho inteiro de novo.
TENTATIVAS_EXTRACAO = 3
#: Quanto (s) a extração entra antes do corte para depois cortar exato na saída: maior que um segmento
#: HLS (2 s na Twitch, até ~6 s em outras fontes), para vídeo e áudio separados começarem juntos.
MARGEM_EXTRACAO = 10.0
#: Pausa (s) antes de tentar de novo, para a rede se recompor.
ESPERA_NOVA_TENTATIVA = 3


def cortar_trecho_local(ampliado, trecho, deslocamento, duracao, execucao):
    """Tira o trecho exato do arquivo já baixado com a margem, sem rede.

    Decodifica e corta na saída (o -ss depois do -i), como a extração: áudio e vídeo saem na mesma
    régua de tempo. Uma cópia sem recodificar (-c copy) cortaria o áudio por pacote e dependeria da
    "edit list" do MP4, que cada player trata de um jeito: era o risco de dessincronia.
    """
    cmd = ["ffmpeg", "-y", "-nostats", "-i", ampliado, "-ss", f"{deslocamento:.3f}", "-t", str(duracao),
           "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18", "-c:a", "aac", "-b:a", "192k", trecho]
    res = executar_comando(cmd, execucao=execucao, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if res.returncode:
        raise ErroFFmpeg(tr('ffmpeg.extrair_trecho'), res.stderr)


def renovar_fontes(resolver_video, fonte_audio, fonte_video):
    """Links novos da plataforma (os de CDN vencem ou podem ser recusados). O áudio local da análise
    é mantido quando a plataforma só devolve o vídeo."""
    audio_separado = fonte_audio != fonte_video
    fontes = resolver_video()
    if isinstance(fontes, tuple):
        return fontes
    return (fonte_audio if audio_separado else fontes), fontes


def trechos_manuais(trechos, fonte_audio, fonte_video, pasta_temp, execucao, termos, idioma, com_audio):
    """Modo manual: (transcrição, resultado) no formato da curadoria, com os trechos marcados à mão.

    Não há IA: cada trecho vira um corte, na ordem do vídeo. Com áudio, o Whisper transcreve só os
    trechos (a legenda); sem áudio, os cortes saem sem legenda. Trecho além do fim do vídeo é
    recusado com a duração real, antes de baixar qualquer coisa.
    """
    from core.audio import medir_duracao
    from core.config import formatar_tempo
    from core.erros import ErroEsperado
    from core.hybrid import _transcrever_amostra
    from core.whisper import carregar_modelo
    duracao = medir_duracao(fonte_video, execucao)
    if not duracao:
        raise ErroEsperado(tr('manual.sem_duracao'))
    ordenados = sorted(trechos, key=lambda t: (t['inicio'], t['fim']))
    fora = [str(n) for n, t in enumerate(ordenados, 1) if t['fim'] > duracao + .5]
    if fora:
        raise ErroEsperado(tr('manual.fora_do_video', duracao=formatar_tempo(duracao), trechos=', '.join(fora)))
    modelo = carregar_modelo() if com_audio else None
    tempos = {'extracao_audio_trechos': 0., 'transcricao_trechos': 0.}
    palavras, selecionados = [], []
    for indice, trecho in enumerate(ordenados):
        execucao.verificar()
        inicio, fim = trecho['inicio'], min(trecho['fim'], duracao)
        if modelo is not None:
            atualizar_estado(tr('status.manual_transcrevendo', atual=indice+1, total=len(ordenados)), 2,
                             30 + int(18 * indice / len(ordenados)))
            extra = _transcrever_amostra(modelo, fonte_audio, {'inicio': inicio, 'fim': fim},
                                         Path(pasta_temp) / f"manual_{indice}.wav", execucao, termos, tempos, idioma)
            palavras += [{'start': inicio + p['start'], 'end': inicio + p['end'], 'word': p['word'], 'amostra': indice}
                         for seg in extra['segmentos'] for p in seg['palavras']]
        selecionados.append({'inicio': inicio, 'fim': fim, 'amostra': indice, 'avaliacao': 'manual'})
    resumo = dict(situacao='manual', mensagem=tr('curadoria.manual', total=len(selecionados)),
                  selecionados=len(selecionados))
    # A margem da Revisão transcreve só o que ficou fora dos trechos (com áudio); sem áudio, não há o que transcrever.
    amostragem = [{'inicio': t['inicio'], 'fim': t['fim']} for t in selecionados] if modelo is not None else []
    return ({'duracao': duracao, 'palavras': palavras, 'amostragem': amostragem, 'manual': True},
            {'selecionados': selecionados, 'resumo_curadoria': resumo, 'tempos_manual': tempos})


def preparar_cortes_contextuais(entrada, fonte_audio, fonte_video, pasta_temp, max_cortes, execucao, ignorar_inicio, termos, resolver_video=None, modo="contexto", limite_amostras=40, idioma="pt", foco="", trechos=None):
    report_id = uuid.uuid4().hex + ".json"
    caminho = REPORT_DIR / report_id
    with estado_lock:
        estado_pipeline["relatorio_curadoria"] = f"/api/relatorios-curadoria/{report_id}"
    relatorio = {"entrada": entrada, "estado": "transcrevendo", "selecionados": []}

    def registrar(dados):
        relatorio.update(dados)
        relatorio['modo'] = modo
        salvar_json(caminho, relatorio)

    registrar({})
    try:
        # Sem trilha de áudio (só no modo manual chega aqui): o corte ganha uma faixa de silêncio.
        com_audio = modo != 'manual' or tem_trilha(fonte_audio, 'a', execucao)
        # Vídeo do computador (celular): 10 bits e HDR viram SDR de 8 bits aqui, uma vez (core/cores.py).
        # Links (Twitch, YouTube, Kick) já chegam em 8 bits: só o formato vai junto, sem medir pela rede.
        filtro_cor = cores.filtro_do_arquivo(fonte_video) if plataforma(entrada) == 'arquivo' else cores.OITO_BITS
        if modo == 'manual':
            transcricao, resultado = trechos_manuais(trechos or [], fonte_audio, fonte_video, pasta_temp, execucao,
                                                     termos, idioma, com_audio)
            with estado_lock:
                estado_pipeline['resumo_curadoria'] = resultado['resumo_curadoria']
            registrar({**resultado, "termos_jogo": termos, "idioma": idioma, "estado": "extraindo"})
        elif modo in AMOSTRADOS:
            transcricao, _ = transcrever_hibrido(fonte_audio, pasta_temp, execucao, termos, ignorar_inicio,
                                                 limite_amostras, registrar, entrada=entrada, modo=modo, idioma=idioma)
            cache = str(REPORT_DIR / (report_id[:-5] + "_amostras.json"))
            salvar_json(cache, transcricao)
        else:
            transcricao, cache = transcrever_completo(fonte_audio, entrada, pasta_temp, execucao, termos, idioma)
        if modo != 'manual':
            registrar({"transcricao": cache, "termos_jogo": termos, "idioma": idioma, "foco": foco, "estado": "analisando"})
            inicio_curadoria = time.monotonic()
            resultado = analisar_contexto(transcricao, max_cortes, execucao, ignorar_inicio, termos, registrar,
                                          usar_cache=True, idioma=idioma, foco=foco)
            resumo = resultado.get('resumo_curadoria') or resumir_curadoria(resultado)
            with estado_lock:
                estado_pipeline['resumo_curadoria'] = resumo
            registrar({**resultado, "estado": "extraindo", "tempo_curadoria": time.monotonic()-inicio_curadoria})
        # Os links da CDN não são renovados por precaução: cada consulta à plataforma pode esbarrar num
        # bloqueio (o "not a bot" do YouTube) mesmo com os links atuais ainda válidos, e a análise inteira
        # se perdia. Um link vencido falha logo na extração (403), que pede links novos e tenta de novo.
        # Cortes que encostam na borda da amostra: transcreve além dela para fechar a frase.
        if modo in AMOSTRADOS and resultado["selecionados"]:
            reajustados = estender_bordas(resultado["selecionados"], transcricao, fonte_audio, pasta_temp,
                                          execucao, termos, idioma, ignorar_inicio)
            if reajustados:
                registro.atividade('transcricao', f"[Curadoria] {reajustados} corte(s) reajustado(s) com a fala além da amostra.")
                registrar({"selecionados": resultado["selecionados"], "bordas_estendidas": reajustados})
            execucao.verificar()
        cortes = []
        inicio_extracao = time.monotonic()
        for indice, candidato in enumerate(resultado["selecionados"]):
            execucao.verificar()
            inicio, fim = candidato["inicio"], candidato["fim"]
            trecho = str(Path(pasta_temp) / f"trecho_contexto_{indice+1}.mp4")
            # Baixa uma vez só o corte com a margem da Revisão de cada lado; o trecho exato sai desse
            # arquivo, localmente. Antes a margem era baixada de novo, pela rede, depois de cada render.
            a, b = max(0., inicio - MARGEM_REVISAO), min(transcricao['duracao'], fim + MARGEM_REVISAO)
            ampliado = str(Path(pasta_temp) / f"ampliado_contexto_{indice+1}.mp4")
            atualizar_estado(tr('status.corte_contexto', atual=indice+1, total=len(resultado['selecionados'])), 2, 49)
            identificacao = f"[Extração {indice+1}/{len(resultado['selecionados'])}]"
            registro.atividade('fonte', f"{identificacao} Iniciando trecho {inicio:.2f}s–{fim:.2f}s (duração {fim-inicio:.2f}s).")
            progresso = Path(pasta_temp) / f"progresso_contexto_{indice+1}.txt"
            def montar_comando():
                # Entra um pouco antes e corta exato na saída, já com os fluxos decodificados na mesma régua
                # de tempo. Com vídeo e áudio em listas HLS separadas (Twitch), o -ss na entrada cai em
                # segmentos diferentes: o vídeo chegava a começar quase 2 s depois do áudio, e o corte saía
                # dessincronizado.
                margem = min(MARGEM_EXTRACAO, a)
                antes = f"{a - margem:.3f}"
                cmd = ["ffmpeg", "-y", "-nostats", "-progress", str(progresso), "-ss", antes, "-i", fonte_video]
                if not com_audio:
                    # Vídeo mudo: silêncio do tamanho do trecho, para o corte e a Revisão terem áudio.
                    cmd += ["-f", "lavfi", "-t", f"{b - a + margem:.3f}", "-i", "anullsrc=r=48000:cl=stereo",
                            "-map", "0:v:0", "-map", "1:a:0"]
                elif fonte_audio != fonte_video:
                    cmd += ["-ss", antes, "-i", fonte_audio, "-map", "0:v:0", "-map", "1:a:0"]
                # crf 18: este arquivo vira a base da Revisão, que é renderizada de novo a cada ajuste.
                return cmd + ["-ss", f"{margem:.3f}", "-t", str(b-a), "-vf", filtro_cor,
                              "-c:v", "libx264", "-preset", "ultrafast",
                              "-crf", "18", "-c:a", "aac", "-b:a", "192k", ampliado]
            cmd = montar_comando()
            marco_corte = time.monotonic()
            # Sem -rw_timeout de propósito: no HLS ele faz o FFmpeg pular o pedaço que não chegou e seguir,
            # e o corte sairia com um salto. Travou, o trecho inteiro é baixado de novo.
            for tentativa in range(1, TENTATIVAS_EXTRACAO + 1):
                progresso.unlink(missing_ok=True)
                marco_tentativa = time.monotonic()
                try:
                    res = executar_comando(cmd, execucao=execucao, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                           monitor=vigiar_avanco(progresso, LIMITE_SEM_AVANCO, identificacao))
                    falha = f"FFmpeg terminou com erro {res.returncode}" if res.returncode else None
                except PipelineCancelado:
                    registro.atividade('fonte', f"{identificacao} Cancelado após {time.monotonic()-marco_corte:.1f}s.")
                    raise
                except SemAvanco as parada:
                    res, falha = None, str(parada)
                finally:
                    progresso.unlink(missing_ok=True)
                if not falha:
                    break
                registro.aviso('ffmpeg', f"{identificacao} {falha} após {time.monotonic()-marco_tentativa:.1f}s "
                                         f"(tentativa {tentativa}/{TENTATIVAS_EXTRACAO}).")
                if tentativa == TENTATIVAS_EXTRACAO:
                    raise ErroFFmpeg(tr('ffmpeg.extrair_trecho'), res.stderr if res is not None else falha)
                execucao.verificar()
                time.sleep(ESPERA_NOVA_TENTATIVA)
                execucao.verificar()
                # Repetir um link recusado (403) ou vencido não adianta: pede links novos antes de tentar de novo.
                if resolver_video:
                    try:
                        fonte_audio, fonte_video = renovar_fontes(resolver_video, fonte_audio, fonte_video)
                        cmd = montar_comando()
                        registro.atividade('fonte', f"{identificacao} Links novos obtidos da plataforma.")
                    except Exception as erro:  # noqa: BLE001 - sem links novos, tenta com os atuais
                        registro.aviso('fonte', f"{identificacao} Não foi possível renovar os links ({erro}); usando os atuais.")
                    execucao.verificar()
                registro.atividade('fonte', f"{identificacao} Baixando o trecho de novo.")
            # Um trecho sem imagem (a fonte só liberou o áudio) quebraria só na renderização, com o erro do FFmpeg.
            if not tem_trilha(ampliado, 'v', execucao):
                raise ValueError(tr('link.so_audio'))
            cortar_trecho_local(ampliado, trecho, inicio - a, fim - inicio, execucao)
            registro.atividade('fonte', f"{identificacao} Extração concluída em {time.monotonic()-marco_corte:.1f}s.")
            palavras = [
                {"word": p["word"], "start": max(0, p["start"]-inicio), "end": min(fim, p["end"])-inicio}
                for p in transcricao["palavras"] if p["end"] > inicio and p["start"] < fim
                and (modo not in AMOSTRADOS + ("manual",) or p.get("amostra") == candidato.get("amostra"))
            ]
            cortes.append({"inicio": inicio, "duracao": fim-inicio, "palavras": palavras,
                           "trecho_path": trecho, "curadoria": {**candidato, "relatorio": report_id},
                           "reserva_origem": dict(inicio=inicio, fim=fim, a=a, b=b, ampliado=ampliado,
                                                  duracao=transcricao['duracao'], transcricao=transcricao,
                                                  termos=termos, idioma=idioma)})
        registrar({"estado": "selecao_concluida", "tempo_extracao_video": time.monotonic()-inicio_extracao,
                   "observacao": "A renderização dos arquivos é uma etapa posterior."})
        if not cortes:
            raise ValueError(tr('pipeline.sem_cortes_falas'))
        return cortes
    except PipelineCancelado:
        registrar({"estado": "cancelado"})
        raise
    except Exception as erro:
        registrar({"estado": "erro", "erro": str(erro), **({"erro_detalhe": erro.detalhe} if isinstance(erro, ErroFFmpeg) else {})})
        raise
