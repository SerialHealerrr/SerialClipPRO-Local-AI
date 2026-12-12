"""Contexto sob demanda com orçamento explícito de áudio, sem cache integral."""
import math
from pathlib import Path
import subprocess
import time
import wave
from core.textos import tr

from core import transcription
from core.whisper import MODELO, carregar_modelo, dispositivo
from core.idiomas import para_whisper
from core.audio import detectar_segmentos_narrativos, medir_duracao
from core.config import atualizar_estado, formatar_tempo
from core.execution import executar_vigiado
from core.erros import ErroFFmpeg


def planejar_janelas(picos, duracao, limite=40, ignorar_inicio=0):
    """Reserva 1/3 da amostra para cobertura temporal, independente do volume."""
    inicio = ignorar_inicio if duracao > ignorar_inicio else 0
    if not math.isfinite(duracao) or duracao <= inicio:
        return []
    # Quando o orçamento cobre o vídeo inteiro, uma transcrição contínua no lugar de amostras: sem
    # emendas, um corte nunca termina na borda de uma amostra, e o Whisper não fecha com ponto final
    # uma frase que continua depois. O áudio transcrito não passa do que o orçamento já permitia.
    if duracao - inicio <= limite * 90.:
        return [{'inicio': inicio, 'fim': duracao, 'origem': 'integral'}]
    tamanho = min(90., duracao-inicio)
    quantidade = min(limite, max(1, math.ceil((duracao-inicio)/tamanho)))
    cobertura = max(1, math.ceil(quantidade/3))
    janelas = []

    def adicionar(centro, origem):
        a = max(inicio, min(centro-30, duracao-tamanho))
        b = min(duracao, a+tamanho)
        if any(max(0, min(b, j['fim'])-max(a, j['inicio'])) > tamanho*.25 for j in janelas):
            return
        if len(janelas) < quantidade:
            janelas.append({'inicio': a, 'fim': b, 'origem': origem})

    for i in range(cobertura):
        adicionar(inicio+(i+.5)*(duracao-inicio)/cobertura, 'cobertura_temporal')
    # Distribui os picos pela VOD, sem preencher primeiro todas as vagas no início.
    candidatos = [p for p in picos if inicio <= p < duracao]
    while candidatos and len(janelas) < quantidade:
        centro = max(candidatos, key=lambda p: min(abs(p-(j['inicio']+j['fim'])/2) for j in janelas))
        candidatos.remove(centro)
        adicionar(centro, 'pico_audio')
    for i in range(quantidade*2):
        adicionar(inicio+(i+.5)*(duracao-inicio)/(quantidade*2), 'cobertura_temporal')
    return sorted(janelas, key=lambda j: j['inicio'])


def planejar_picos(picos, duracao, ignorar_inicio=0, tamanho=90.):
    """Uma amostra por pico de áudio (30 s antes, 60 s depois), sem cobertura temporal.

    É o modo Picos: todas as amostras são avaliadas e os cortes saem pela nota,
    não pela ordem em que os picos aparecem na VOD.
    """
    inicio = ignorar_inicio if duracao > ignorar_inicio else 0
    if not math.isfinite(duracao) or duracao <= inicio:
        return []
    tamanho = min(tamanho, duracao - inicio)
    janelas = []
    for centro in sorted(picos):
        if not inicio <= centro < duracao:
            continue
        a = max(inicio, min(centro - 30, duracao - tamanho))
        b = min(duracao, a + tamanho)
        if any(max(0, min(b, j['fim']) - max(a, j['inicio'])) > tamanho * .25 for j in janelas):
            continue
        janelas.append({'inicio': a, 'fim': b, 'origem': 'pico_audio'})
    return janelas


def _transcrever_amostra(modelo, fonte, janela, arquivo, execucao, termos, tempos, idioma="pt", ao_progresso=None):
    """Transcreve uma amostra. Tempos relativos ao início da amostra.

    ``ao_progresso(segundos, duracao)`` acompanha uma amostra longa (o vídeo inteiro).
    """
    t = time.monotonic()
    # Lê da rede (na transcrição integral, até 1 h de áudio): com vigia, uma queda da CDN não trava a execução.
    res = executar_vigiado([
        'ffmpeg', '-y', '-ss', str(janela['inicio']), '-i', fonte,
        '-t', str(janela['fim']-janela['inicio']), '-vn', '-map', '0:a:0',
        '-ac', '1', '-ar', '16000', '-c:a', 'pcm_s16le', str(arquivo),
    ], execucao=execucao, arquivo_progresso=Path(arquivo).with_suffix('.progresso.txt'),
        rotulo=f"[Amostra {janela['inicio']:.0f}s–{janela['fim']:.0f}s]", etapa='rede.etapa_amostra',
        stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    tempos['extracao_audio_trechos'] += time.monotonic()-t
    if res.returncode:
        raise ErroFFmpeg(tr('ffmpeg.extrair_amostra'), res.stderr)
    try:
        with wave.open(str(arquivo), 'rb') as wav:
            duracao = wav.getnframes()/wav.getframerate()
        t = time.monotonic()
        iterator, _ = modelo.transcribe(str(arquivo), language=para_whisper(idioma), word_timestamps=True,
                                        beam_size=5, vad_filter=True, hotwords=termos or None)
        segmentos = []
        for seg in iterator:
            execucao.verificar()
            a, b = max(0., float(seg.start)), min(duracao, float(seg.end))
            if not math.isfinite(a) or not math.isfinite(b) or b <= a or not seg.text.strip():
                continue
            palavras = []
            for w in seg.words or []:
                st, et = max(a, float(w.start)), min(b, float(w.end))
                if math.isfinite(st) and math.isfinite(et) and et > st and w.word.strip():
                    palavras.append({'start': st, 'end': et, 'word': w.word.strip()})
            segmentos.append({'start': a, 'end': b, 'text': seg.text.strip(), 'palavras': palavras})
            if ao_progresso:
                ao_progresso(b, duracao)
        tempos['transcricao_trechos'] += time.monotonic()-t
    finally:
        arquivo.unlink(missing_ok=True)
    return {'versao': 1, 'duracao': duracao, 'segmentos': segmentos}


def cache_do_mapa(entrada, duracao, ignorar_inicio):
    """Onde fica o mapa de áudio deste VOD (com esta duração e esta abertura ignorada)."""
    return transcription.CACHE_DIR / 'mapas' / (transcription.chave(
        'mapa_audio', 1, transcription.identidade_entrada(entrada), round(duracao), ignorar_inicio) + '.json')


def mapear_audio(fonte, entrada, ignorar_inicio, execucao, rotulo=''):
    """Picos de áudio da fonte, com cache por VOD.

    A chave inclui a duração atual da fonte: o VOD de uma live em andamento
    cresce, e um mapa antigo deixaria o final de fora. Sem duração conhecida,
    a varredura é refeita.
    """
    cache = None
    duracao = medir_duracao(fonte, execucao)
    if entrada is not None:
        if duracao:
            cache = cache_do_mapa(entrada, duracao, ignorar_inicio)
            salvo = transcription.ler_json(cache)
            if isinstance(salvo, dict) and isinstance(salvo.get('picos'), list) and salvo.get('duracao', 0) > 0:
                atualizar_estado(tr('status.mapa_cache'), 2, 15)
                return {**salvo, 'do_cache': True}
    def progresso(lido, total):
        # A varredura ocupa de 15% a 25% da barra; a transcrição das amostras vem depois.
        atualizar_estado(tr('status.mapeando_progresso', rotulo=rotulo, feito=formatar_tempo(lido),
                            total=formatar_tempo(total)), 2, 15 + int(10 * lido / total))

    mapa = detectar_segmentos_narrativos(fonte, execucao=execucao, ignorar_inicio_segundos=ignorar_inicio,
                                         retornar_detalhes=True, duracao=duracao, ao_progresso=progresso)
    execucao.verificar()
    if cache and mapa['duracao'] > 0:
        transcription.salvar_json(cache, mapa)
    return mapa


def transcrever_hibrido(fonte, pasta_temp, execucao, termos, ignorar_inicio, limite, registrar, entrada=None,
                        modo='hibrido', idioma='pt'):
    """Amostra e transcreve a fonte.

    No Híbrido, as amostras combinam picos de áudio e cobertura temporal; no
    Picos, há uma amostra por pico. Com ``entrada``, cada amostra transcrita
    fica em cache: uma nova execução da mesma VOD (por exemplo, depois de uma
    queda do Ollama) só transcreve as amostras que faltam.
    """
    rotulo = tr('status.rotulo_picos' if modo == 'picos' else 'status.rotulo_hibrido')
    tempos = {}
    atualizar_estado(tr('status.mapeando', rotulo=rotulo), 2, 15)
    t = time.monotonic()
    mapa = mapear_audio(fonte, entrada, ignorar_inicio, execucao, rotulo)
    tempos['varredura_audio'] = time.monotonic()-t
    tempos['mapa_do_cache'] = bool(mapa.get('do_cache'))
    if modo == 'picos':
        plano = planejar_picos(mapa['picos'], mapa['duracao'], ignorar_inicio)
        limite = len(plano)
    else:
        plano = planejar_janelas(mapa['picos'], mapa['duracao'], limite, ignorar_inicio)
    if not plano:
        raise ValueError(tr('pipeline.sem_amostras'))
    registrar({'amostragem': plano, 'orcamento_trechos': limite,
               'segundos_audio_planejados': sum(j['fim']-j['inicio'] for j in plano), 'tempos_hibrido': tempos})
    execucao.verificar()
    tempos.update(extracao_audio_trechos=0., transcricao_trechos=0., amostras_do_cache=0)
    modelo = None
    segmentos, palavras, grupos = [], [], []
    for indice, janela in enumerate(plano):
        execucao.verificar()
        if janela.get('origem') == 'integral':
            atualizar_estado(tr('status.transcrevendo_integral', rotulo=rotulo, pct=0, dispositivo=dispositivo()), 2, 25)
        else:
            atualizar_estado(tr('status.transcrevendo_amostra', rotulo=rotulo, atual=indice+1, total=len(plano), dispositivo=dispositivo()), 2, 25+int(9*indice/len(plano)))
        cache = None
        if entrada is not None:
            cache = transcription.CACHE_DIR / 'amostras' / (transcription.chave(
                'amostra_hibrido', 1, transcription.identidade_entrada(entrada), round(janela['inicio'], 3),
                round(janela['fim'], 3), MODELO, idioma, termos) + '.json')
        dados = transcription.ler_json(cache) if cache else None
        if dados and dados.get('versao') == 1 and isinstance(dados.get('segmentos'), list):
            tempos['amostras_do_cache'] += 1
        else:
            if modelo is None:
                t = time.monotonic()
                modelo = carregar_modelo()
                tempos['carregamento_whisper'] = time.monotonic()-t
            progresso = None
            if janela.get('origem') == 'integral':
                # Uma amostra só, de vários minutos: a barra anda com a transcrição.
                def progresso(lido, total):
                    fracao = min(1., lido / total) if total else 0.
                    atualizar_estado(tr('status.transcrevendo_integral', rotulo=rotulo, pct=int(100 * fracao),
                                        dispositivo=dispositivo()), 2, 25 + int(9 * fracao))
            dados = _transcrever_amostra(modelo, fonte, janela, Path(pasta_temp) / f"amostra_{indice}.wav",
                                         execucao, termos, tempos, idioma, ao_progresso=progresso)
            execucao.verificar()
            if cache:
                transcription.salvar_json(cache, dados)
        offset = janela['inicio']
        grupo = []
        for seg in dados['segmentos']:
            # Índice da amostra acompanha cada segmento, para legendas sem duplicação.
            item = {'id': f's{len(segmentos)+1:06d}', 'start': offset+seg['start'], 'end': offset+seg['end'],
                    'text': seg['text'], 'amostra': indice}
            segmentos.append(item)
            grupo.append(item)
            palavras.extend({'start': offset+p['start'], 'end': offset+p['end'], 'word': p['word'], 'amostra': indice}
                            for p in seg['palavras'])
        grupos.append(grupo)
        registrar({'tempos_hibrido': tempos, 'amostras_transcritas': indice+1})
    execucao.verificar()
    return {'duracao': mapa['duracao'], 'segmentos': segmentos, 'palavras': palavras,
            'janelas_amostradas': grupos, 'amostragem': plano}, tempos


#: Um corte a até esta distância (s) da borda da sua amostra provavelmente continua além dela.
PERTO_DA_BORDA = 3.0
#: Quanto (s) transcrever além da borda para o corte terminar (ou começar) a frase em andamento.
EXTENSAO_BORDA = 30.0
#: A extensão começa um pouco antes da borda: o Whisper ganha contexto, e as palavras do fim da
#: amostra, onde ele costuma pôr um ponto final que não existe, são trocadas pelas da extensão.
EMENDA_BORDA = 5.0


def estender_bordas(selecionados, transcricao, fonte, pasta_temp, execucao, termos, idioma='pt', ignorar_inicio=0):
    """Transcreve além da amostra os cortes que encostam na borda dela e reajusta os limites.

    A IA só vê a fala da amostra; um corte que termina (ou começa) na borda provavelmente corta
    uma frase que continua. A extensão traz a fala que faltava, e o limite vai até o fim da frase
    em andamento na borda, dentro da tolerância de duração. Altera ``selecionados`` e as palavras
    da ``transcricao`` (a legenda usa as novas). Devolve quantos cortes foram reajustados. Sem
    amostras (vídeo transcrito inteiro), não faz nada.
    """
    from core.boundaries import refinar
    from core.curation import DURACAO_MINIMA, DURACAO_MAXIMA, DURACAO_TOLERANCIA
    plano = transcricao.get('amostragem') or []
    if not plano or any(j.get('origem') == 'integral' for j in plano):
        return 0
    duracao = transcricao['duracao']
    pedidos = []
    for candidato in selecionados:
        indice = candidato.get('amostra')
        if not isinstance(indice, int) or not 0 <= indice < len(plano):
            continue
        janela = plano[indice]
        lados = []
        if candidato['fim'] >= janela['fim'] - PERTO_DA_BORDA and janela['fim'] < duracao - 1:
            lados.append('fim')
        if candidato['inicio'] <= janela['inicio'] + PERTO_DA_BORDA and janela['inicio'] > ignorar_inicio + 1:
            lados.append('inicio')
        if lados:
            pedidos.append((candidato, indice, lados))
    if not pedidos:
        return 0

    modelo = carregar_modelo()
    tempos = {'extracao_audio_trechos': 0., 'transcricao_trechos': 0.}
    palavras = transcricao['palavras']
    feitas = {}
    reajustados = 0
    for numero, (candidato, indice, lados) in enumerate(pedidos, 1):
        execucao.verificar()
        atualizar_estado(tr('status.estendendo_borda', atual=numero, total=len(pedidos)), 2, 49)
        janela = plano[indice]
        for lado in lados:
            if (indice, lado) in feitas:
                continue  # outro corte já estendeu esta borda
            if lado == 'fim':
                a, b = max(janela['inicio'], janela['fim'] - EMENDA_BORDA), min(duracao, janela['fim'] + EXTENSAO_BORDA)
            else:
                a, b = max(ignorar_inicio, janela['inicio'] - EXTENSAO_BORDA), min(janela['fim'], janela['inicio'] + EMENDA_BORDA)
            extra = _transcrever_amostra(modelo, fonte, {'inicio': a, 'fim': b},
                                         Path(pasta_temp) / f"borda_{indice}_{lado}.wav", execucao, termos, tempos, idioma)
            novas = [{'start': a + p['start'], 'end': a + p['end'], 'word': p['word'], 'amostra': indice}
                     for seg in extra['segmentos'] for p in seg['palavras']]
            palavras[:] = sorted([p for p in palavras if not (p.get('amostra') == indice and a <= p['start'] < b)] + novas,
                                 key=lambda p: (p['start'], p['end']))
            feitas[(indice, lado)] = (a, b)
        # A IA marcou até onde havia fala: o reajuste parte da borda e fecha a frase em andamento nela.
        inicio = janela['inicio'] if 'inicio' in lados else candidato['inicio']
        fim = janela['fim'] if 'fim' in lados else candidato['fim']
        vizinhas = [p for p in palavras if p.get('amostra') == indice
                    and inicio - EXTENSAO_BORDA - 5 < p['start'] < fim + EXTENSAO_BORDA + 5]
        novo = refinar(vizinhas, inicio, fim, minimo=DURACAO_MINIMA, maximo=DURACAO_MAXIMA,
                       tolerancia=DURACAO_TOLERANCIA)
        if novo is None:
            continue
        candidato.update(inicio=novo[0], fim=min(novo[1], duracao), limites='estendidos',
                         bordas_estendidas=lados)
        reajustados += 1
    return reajustados
