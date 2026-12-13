"""Efeitos da Revisão (aba ③ do Editar Corte): velocidade, remover um pedaço, zoom de impacto, tremor e
transições (flash, escurecer, desfoque).

Os efeitos ficam como uma lista na base do corte, com os tempos do vídeo original da base
(``original.mp4``); o Aplicar renderiza sempre a partir dele, então desfazer é tirar o efeito da lista.

- Efeitos de tempo (velocidade, remover) refazem o recorte do original: cada pedaço mantido entra com a
  própria velocidade e o resto sai. A legenda palavra por palavra passa pela mesma conta (``mapear``).
- Efeitos de câmera (zoom, tremor) entram na composição logo antes da legenda (``filtro_camera``): a
  imagem amplia e treme, a legenda e o título continuam firmes.
- Transições (flash, escurecer, desfoque) entram no mesmo ponto (``filtro_transicoes``). Escurecer no começo
  do corte é um fade de entrada, no fim um fade de saída e no meio um "piscar" no preto.
"""
import math
from array import array
import subprocess

from core.textos import tr

TEMPO = ('velocidade', 'remover')
CAMERA = ('zoom', 'tremor')
TRANSICAO = ('flash', 'escurecer', 'desfoque')
#: Desfoque em degraus (raio, parte central da janela em que vale): sobe até o meio e desce.
DESFOQUE = ((5, 1.0), (8, 0.6), (12, 0.3))
#: Onda do áudio: picos por segundo do original, para a linha do tempo da aba ③.
PICOS_POR_SEGUNDO = 20
#: Fatores oferecidos na biblioteca; o atempo do FFmpeg aceita de 0,5 a 100 numa passada só.
FATORES = (0.5, 1.5, 2.0, 3.0, 4.0)
ZOOM = {'leve': 1.15, 'medio': 1.3, 'forte': 1.5}
#: Deslocamento máximo do tremor, em pixels do corte vertical (1080 de largura).
TREMOR = {'leve': 10, 'forte': 24}
#: O zoom chega ao alvo neste tempo (s): um "soco" rápido, sem o salto seco de um quadro para outro.
RAMPA_ZOOM = 0.12
DURACAO_MINIMA = 0.3
MAXIMO = 40
#: O corte precisa continuar com algo depois dos efeitos de tempo.
SOBRA_MINIMA = 1.0


def ajustar(efeitos, inicio, fim):
    """Efeitos já salvos depois de o corte mudar de tamanho: aparados ao novo intervalo; os que ficaram de
    fora (ou curtos demais) saem. Assim mudar o início ou o fim na aba ① nunca trava o Aplicar."""
    ajustados = []
    for efeito in efeitos:
        a, b = max(efeito.get('inicio', 0), inicio), min(efeito.get('fim', 0), fim)
        if b - a >= DURACAO_MINIMA:
            ajustados.append({**efeito, 'inicio': a, 'fim': b})
    return ajustados


def _conferir(efeito, inicio, fim):
    """Um efeito conferido (tipo, tempos dentro de [inicio, fim], parâmetros); ValueError se não serve."""
    tipo, a, b = efeito.get('tipo'), efeito.get('inicio'), efeito.get('fim')
    if tipo not in TEMPO + CAMERA + TRANSICAO or not all(isinstance(t, (int, float)) and math.isfinite(t) for t in (a, b)):
        raise ValueError(tr('efeitos.invalido'))
    if b - a < DURACAO_MINIMA - 1e-6:
        from core.interface import idioma
        minimo = f'{DURACAO_MINIMA:g}'
        raise ValueError(tr('efeitos.curto', minimo=minimo if idioma() == 'en' else minimo.replace('.', ',')))
    if a < inicio - .01 or b > fim + .01:
        raise ValueError(tr('efeitos.fora_do_corte'))
    item = {'tipo': tipo, 'inicio': round(max(a, inicio), 3), 'fim': round(min(b, fim), 3)}
    if tipo == 'velocidade':
        if efeito.get('fator') not in FATORES:
            raise ValueError(tr('efeitos.invalido'))
        item['fator'] = float(efeito['fator'])
    elif tipo == 'zoom':
        if efeito.get('intensidade') not in ZOOM:
            raise ValueError(tr('efeitos.invalido'))
        item['intensidade'] = efeito['intensidade']
    elif tipo == 'tremor':
        if efeito.get('intensidade') not in TREMOR:
            raise ValueError(tr('efeitos.invalido'))
        item['intensidade'] = efeito['intensidade']
    return item


def normalizar(efeitos, duracao):
    """A lista guardada na base: cada efeito conferido dentro do original inteiro, em ordem.

    Fica guardada inteira, mesmo com efeitos fora do intervalo atual do corte: encurtar o corte na aba ① e
    depois aumentar de novo traz os efeitos de volta. O render usa ``validar(ajustar(...))``.
    """
    if len(efeitos) > MAXIMO:
        raise ValueError(tr('efeitos.muitos', maximo=MAXIMO))
    return sorted((_conferir(e, 0, duracao) for e in efeitos), key=lambda e: (e['inicio'], e['fim']))


def validar(efeitos, inicio, fim):
    """Lista conferida e em ordem; ValueError com a frase para a tela se algum efeito não serve."""
    if len(efeitos) > MAXIMO:
        raise ValueError(tr('efeitos.muitos', maximo=MAXIMO))
    conferidos = sorted((_conferir(e, inicio, fim) for e in efeitos), key=lambda e: (e['inicio'], e['fim']))
    tempo = [e for e in conferidos if e['tipo'] in TEMPO]
    for anterior, atual in zip(tempo, tempo[1:], strict=False):
        if atual['inicio'] < anterior['fim'] - 1e-6:
            raise ValueError(tr('efeitos.sobrepostos'))
    if duracao_final(pedacos(conferidos, inicio, fim)) < SOBRA_MINIMA:
        raise ValueError(tr('efeitos.sem_sobra'))
    return conferidos


def pedacos(efeitos, inicio, fim):
    """Partes mantidas do original, em ordem: [(de, até, fator)]; sem efeito de tempo, o corte inteiro."""
    partes, cursor = [], inicio
    for efeito in sorted((e for e in efeitos if e['tipo'] in TEMPO), key=lambda e: e['inicio']):
        a, b = max(efeito['inicio'], inicio), min(efeito['fim'], fim)
        if b <= cursor:
            continue
        if a > cursor:
            partes.append((cursor, a, 1.0))
        if efeito['tipo'] == 'velocidade':
            partes.append((max(a, cursor), b, efeito['fator']))
        cursor = b
    if cursor < fim:
        partes.append((cursor, fim, 1.0))
    return [p for p in partes if p[1] - p[0] > 1e-3]


def tem_tempo(efeitos):
    return any(e['tipo'] in TEMPO for e in efeitos)


def duracao_final(partes):
    return sum((b - a) / fator for a, b, fator in partes)


def mapear(t, partes, lado='inicio'):
    """Tempo do original no corte final. Num pedaço removido, ``lado`` decide: 'inicio' vai para o
    começo do que vem depois, 'fim' para o fim do que veio antes. Fora dos pedaços: None."""
    saida = 0.0
    for a, b, fator in partes:
        if t < a:
            return saida if lado == 'inicio' else (saida if saida > 0 else None)
        if t <= b:
            return saida + (t - a) / fator
        saida += (b - a) / fator
    return saida if lado == 'fim' else None


def remapear_palavras(grupos, partes):
    """As palavras de cada frase no tempo do corte final (como ``palavras_no_intervalo``); as que caem num
    pedaço removido saem."""
    resultado = []
    for grupo in grupos:
        palavras = []
        for p in grupo['palavras']:
            de, ate = mapear(p['start'], partes, 'inicio'), mapear(p['end'], partes, 'fim')
            if de is not None and ate is not None and ate - de > 0.02:
                palavras.append({'start': round(de, 3), 'end': round(ate, 3), 'word': p['word']})
        resultado.append(palavras)
    return resultado


def filtro_recorte(partes, fps):
    """filter_complex que monta o corte com as velocidades e sem os pedaços removidos: saídas [v] e [a].

    O ``fps`` fixo no fim evita quadros faltando na câmera lenta (cada quadro passa a durar o dobro)."""
    cadeias, juntar = [], ''
    for i, (a, b, fator) in enumerate(partes):
        video = f'[0:v]trim={a:.3f}:{b:.3f},setpts=(PTS-STARTPTS)/{fator:g}[v{i}]'
        audio = f'[0:a]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS' + (f',atempo={fator:g}' if fator != 1 else '') + f'[a{i}]'
        cadeias += [video, audio]
        juntar += f'[v{i}][a{i}]'
    cadeias.append(f'{juntar}concat=n={len(partes)}:v=1:a=1[vc][a]')
    cadeias.append(f'[vc]fps={fps}[v]')
    return ';'.join(cadeias)


def taxa_de_quadros(caminho, executar):
    """Quadros por segundo do vídeo (como o ffprobe dá: '30000/1001'); 30 se não der para ler."""
    resultado = executar(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=avg_frame_rate',
                          '-of', 'default=noprint_wrappers=1:nokey=1', str(caminho)])
    taxa = (getattr(resultado, 'stdout', '') or '').strip().splitlines()
    try:
        numerador, _, denominador = taxa[0].partition('/')
        if float(numerador) / float(denominador or 1) > 0:
            return taxa[0]
    except (IndexError, ValueError, ZeroDivisionError):
        pass
    return '30'


def filtro_camera(efeitos, partes, largura=1080, altura=1920):
    """Sufixo de filtros (",scale=...,crop=...") com zoom e tremor no tempo do corte final; vazio sem eles.

    A imagem é ampliada quadro a quadro e recortada de volta ao tamanho do corte: no zoom, pelo centro; no
    tremor, com o centro oscilando. O tremor amplia um pouco a imagem para ter de onde oscilar.
    """
    zoom, dx, dy = [], [], []
    for i, efeito in enumerate(e for e in efeitos if e['tipo'] in CAMERA):
        a, b = mapear(efeito['inicio'], partes, 'inicio'), mapear(efeito['fim'], partes, 'fim')
        if a is None or b is None or b - a < 0.05:
            continue
        janela = f'between(t,{a:.3f},{b:.3f})'
        if efeito['tipo'] == 'zoom':
            zoom.append(f'{ZOOM[efeito["intensidade"]] - 1:g}*{janela}*clip((t-{a:.3f})/{RAMPA_ZOOM},0,1)')
        else:
            amplitude = TREMOR[efeito['intensidade']]
            zoom.append(f'{(2 * amplitude + 8) / largura:.4f}*{janela}')
            dx.append(f'{amplitude}*{janela}*sin(t*71+{i})')
            dy.append(f'{amplitude}*{janela}*cos(t*53+{i})')
    if not zoom:
        return ''
    fator = '(1+' + '+'.join(zoom) + ')'
    x = f'(in_w-{largura})/2' + ''.join(f'+{d}' for d in dx)
    y = f'(in_h-{altura})/2' + ''.join(f'+{d}' for d in dy)
    return (f",scale=w='trunc(iw*{fator}/2)*2':h='trunc(ih*{fator}/2)*2':eval=frame"
            f",crop={largura}:{altura}:x='{x}':y='{y}'")


def filtro_transicoes(efeitos, partes):
    """Sufixo de filtros com as transições no tempo do corte final (",eq=...,boxblur=..."); vazio sem elas.

    Flash e escurecer mexem no brilho e na saturação quadro a quadro (branco: brilho +1; preto: brilho -1;
    sem cor nos dois); o desfoque liga desfoques em degraus pela janela, mais forte no meio.
    """
    total = duracao_final(partes)
    luz, cor, desfoques = [], [], []
    for efeito in (e for e in efeitos if e['tipo'] in TRANSICAO):
        a, b = mapear(efeito['inicio'], partes, 'inicio'), mapear(efeito['fim'], partes, 'fim')
        if a is None or b is None or b - a < 0.05:
            continue
        d = b - a
        if efeito['tipo'] == 'desfoque':
            for raio, parte in DESFOQUE:
                sobra = d * (1 - parte) / 2
                desfoques.append(f",boxblur={raio}:enable='between(t,{a + sobra:.3f},{b - sobra:.3f})'")
            continue
        if efeito['tipo'] == 'flash':
            pico = a + d * 0.2   # acende rápido e apaga devagar
            forma, sinal = f'min(clip((t-{a:.3f})/{pico - a:.3f},0,1),clip(({b:.3f}-t)/{b - pico:.3f},0,1))', '+'
        elif a < 0.05:           # começo do corte: sai do preto
            forma, sinal = f'clip(({b:.3f}-t)/{d:.3f},0,1)', '-'
        elif b > total - 0.05:   # fim do corte: vai para o preto
            forma, sinal = f'clip((t-{a:.3f})/{d:.3f},0,1)', '-'
        else:
            meio = (a + b) / 2
            forma, sinal = f'min(clip((t-{a:.3f})/{meio - a:.3f},0,1),clip(({b:.3f}-t)/{b - meio:.3f},0,1))', '-'
        luz.append(f'{sinal}{forma}')
        cor.append(f'-{forma}')
    filtro = ''
    if luz:
        filtro += f",eq=brightness='0{''.join(luz)}':saturation='max(0,1{''.join(cor)})':eval=frame"
    return filtro + ''.join(desfoques)


def picos_do_audio(caminho, executar, por_segundo=PICOS_POR_SEGUNDO):
    """Onda do áudio para a linha do tempo: o pico de cada fatia (0 a 1, relativo ao maior do vídeo)."""
    amostras_por_segundo = 8000
    resultado = executar(['ffmpeg', '-v', 'error', '-i', str(caminho), '-vn', '-ac', '1', '-ar', str(amostras_por_segundo),
                          '-f', 's16le', '-'], stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=300)
    if resultado.returncode:
        return []
    dados = array('h')
    dados.frombytes(resultado.stdout[:len(resultado.stdout) // 2 * 2])
    passo = amostras_por_segundo // por_segundo
    picos = [max(map(abs, dados[i:i + passo]), default=0) for i in range(0, len(dados), passo)]
    maior = max(picos, default=0) or 1
    return [round(p / maior, 3) for p in picos]


def recortar(origem, destino, partes, executar):
    """Grava em ``destino`` o corte com os efeitos de tempo; levanta ErroFFmpeg se falhar."""
    from core.erros import ErroFFmpeg
    fps = taxa_de_quadros(origem, lambda comando: executar(comando, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True))
    resultado = executar(['ffmpeg', '-y', '-i', str(origem), '-filter_complex', filtro_recorte(partes, fps),
                          '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '18',
                          '-c:a', 'aac', '-b:a', '192k', str(destino)],
                         stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=600)
    if resultado.returncode:
        raise ErroFFmpeg(tr('ffmpeg.revisao'), resultado.stderr)
