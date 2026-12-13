"""Juntar trechos num vídeo só (Meus trechos, com "Juntar os trechos num vídeo só").

Os trechos podem vir de vídeos diferentes do computador. Cada um é recortado do próprio vídeo, normalizado
(tamanho e fps do primeiro vídeo, até 1920 px no lado maior; cores em SDR de 8 bits; áudio estéreo a 48 kHz;
vídeo mudo ganha silêncio) e emendado na ordem da lista. Um vídeo de outra orientação (deitado no meio de vídeos
em pé, ou o contrário) entra inteiro, com o fundo desfocado, em vez de perder as laterais. O pipeline então segue como no Meus trechos de sempre, sobre a montagem e com um trecho único do começo
ao fim: legenda, enquadramento, marca e base da Revisão funcionam sem mudança.

As **emendas** (onde um pedaço encontra o outro, em segundos da montagem) vão para a base da Revisão, e a aba
③ Efeitos as marca na linha do tempo para receber uma transição.
"""
import math
import os
import subprocess

from core import cores
from core.textos import tr

#: Vídeos diferentes numa montagem.
MAXIMO_VIDEOS = 5
#: Duração total da montagem (s): o mesmo limite de um trecho do Meus trechos.
DURACAO_MAXIMA = 180.0
#: Lado maior da montagem (px). Um celular em 4K deixaria a base da Revisão enorme e cada Aplicar lento, sem
#: ganho visível no corte vertical de 1080 x 1920.
LADO_MAXIMO = 1920
#: Proporção que já conta como outra orientação: acima disso o vídeo entra inteiro, com fundo desfocado.
#: Abaixo (16:9 com 16:10, por exemplo), ele preenche o quadro e perde só uma tira das bordas.
DIFERENCA_PROPORCAO = 1.15


def fontes(trechos, entrada):
    """Os vídeos da montagem, na ordem em que aparecem; trecho sem ``fonte`` usa a ``entrada``."""
    vistas = []
    for trecho in trechos:
        fonte = trecho.get('fonte') or entrada
        if fonte not in vistas:
            vistas.append(fonte)
    return vistas


def conferir(trechos, entrada):
    """ValueError com a frase para a tela se a montagem não serve (vídeos demais ou longa demais)."""
    if len(fontes(trechos, entrada)) > MAXIMO_VIDEOS:
        raise ValueError(tr('montagem.videos_demais', maximo=MAXIMO_VIDEOS))
    total = sum(t['fim'] - t['inicio'] for t in trechos)
    if total > DURACAO_MAXIMA + 0.01:
        raise ValueError(tr('montagem.longa_demais', maximo=int(DURACAO_MAXIMA // 60)))


def emendas(trechos):
    """Segundos da montagem em que um pedaço encontra o próximo."""
    pontos, acumulado = [], 0.0
    for trecho in trechos[:-1]:
        acumulado += trecho['fim'] - trecho['inicio']
        pontos.append(round(acumulado, 3))
    return pontos


def conferir_fins(trechos, entrada, caminhos, execucao=None):
    """ErroEsperado com o vídeo e os números dos trechos (na ordem da lista) que passam do fim dele."""
    from core.audio import medir_duracao
    from core.config import formatar_tempo
    from core.erros import ErroEsperado
    for fonte, caminho in caminhos.items():
        duracao = medir_duracao(caminho, execucao)
        if not duracao:
            raise ErroEsperado(tr('manual.sem_duracao'))
        fora = [str(n) for n, t in enumerate(trechos, 1) if (t.get('fonte') or entrada) == fonte and t['fim'] > duracao + .5]
        if fora:
            raise ErroEsperado(tr('montagem.fora_do_video', video=os.path.basename(caminho),
                                  duracao=formatar_tempo(duracao), trechos=', '.join(fora)))


def tamanho(largura, altura):
    """O tamanho da montagem a partir do primeiro vídeo: até ``LADO_MAXIMO`` no lado maior, sempre par."""
    escala = min(1.0, LADO_MAXIMO / max(largura, altura, 1))
    return max(2, round(largura * escala / 2) * 2), max(2, round(altura * escala / 2) * 2)


def outra_orientacao(dimensoes, largura, altura):
    """O vídeo (largura, altura) tem proporção bem diferente da montagem? Então entra inteiro."""
    w, h = dimensoes
    if not w or not h:
        return False
    return abs(math.log((w / h) / (largura / altura))) > math.log(DIFERENCA_PROPORCAO)


def filtro(pedacos, largura, altura, fps):
    """Filtro do FFmpeg que normaliza e emenda os ``pedacos``.

    Cada pedaço: ``video`` e ``audio`` (índices das entradas; o áudio é a trilha do próprio vídeo ou uma
    entrada de silêncio do tamanho dele), ``cor`` (core/cores.filtro_sdr do vídeo) e ``inteiro`` (outra
    orientação: o vídeo todo no meio, com o próprio vídeo desfocado atrás, como no Vídeo inteiro do Estúdio).
    """
    partes, rotulos = [], []
    fundo_w, fundo_h = max(2, largura // 4 // 2 * 2), max(2, altura // 4 // 2 * 2)
    for n, pedaco in enumerate(pedacos):
        entrada = f"[{pedaco['video']}:v]{pedaco.get('cor', cores.OITO_BITS)}"
        final = f'setsar=1,fps={fps},format=yuv420p,setpts=PTS-STARTPTS[v{n}]'
        if pedaco.get('inteiro'):
            partes.append(f'{entrada},split=2[f{n}][c{n}]')
            partes.append(f'[f{n}]scale={fundo_w}:{fundo_h}:force_original_aspect_ratio=increase,crop={fundo_w}:{fundo_h},'
                          f'boxblur=10:2,eq=brightness=-0.08,scale={largura}:{altura},setsar=1[fd{n}]')
            partes.append(f'[c{n}]scale={largura}:{altura}:force_original_aspect_ratio=decrease:force_divisible_by=2,'
                          f'setsar=1[fr{n}]')
            partes.append(f'[fd{n}][fr{n}]overlay=(W-w)/2:(H-h)/2,{final}')
        else:
            partes.append(f'{entrada},scale={largura}:{altura}:force_original_aspect_ratio=increase,'
                          f'crop={largura}:{altura},{final}')
        partes.append(f"[{pedaco['audio']}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,"
                      f'asetpts=PTS-STARTPTS[a{n}]')
        rotulos.append(f'[v{n}][a{n}]')
    return ';'.join(partes) + f";{''.join(rotulos)}concat=n={len(pedacos)}:v=1:a=1[v][a]"


def montar(trechos, entrada, destino, executar, execucao=None):
    """Grava em ``destino`` os trechos emendados; devolve {'duracao', 'emendas', 'largura', 'altura'}.

    ``executar`` é o executar_comando (com execucao para o cancelamento). Levanta ErroFFmpeg se falhar.
    """
    from core.efeitos import taxa_de_quadros
    from core.erros import ErroFFmpeg
    from core.execution import tem_trilha
    from core.pipeline import arquivo_local, obter_dimensoes_video
    caminhos = {fonte: arquivo_local(fonte) for fonte in fontes(trechos, entrada)}
    conferir_fins(trechos, entrada, caminhos, execucao)
    primeiro = trechos[0].get('fonte') or entrada
    sondar = lambda comando: executar(comando, execucao=execucao, stdout=subprocess.PIPE,  # noqa: E731
                                      stderr=subprocess.PIPE, text=True, timeout=30)
    dimensoes = {fonte: obter_dimensoes_video(caminho, execucao) for fonte, caminho in caminhos.items()}
    largura, altura = tamanho(*dimensoes[primeiro])
    fps = taxa_de_quadros(caminhos[primeiro], sondar)
    com_audio = {fonte: tem_trilha(caminho, 'a', execucao) for fonte, caminho in caminhos.items()}
    cor = {fonte: cores.filtro_do_arquivo(caminho, sondar) for fonte, caminho in caminhos.items()}
    comando, pedacos = ['ffmpeg', '-y', '-nostats'], []
    for trecho in trechos:
        fonte = trecho.get('fonte') or entrada
        duracao = trecho['fim'] - trecho['inicio']
        video = comando.count('-i')   # índice desta entrada: uma por "-i" até aqui
        comando += ['-ss', f"{trecho['inicio']:.3f}", '-t', f'{duracao:.3f}', '-i', caminhos[fonte]]
        audio = video
        if not com_audio[fonte]:
            comando += ['-f', 'lavfi', '-t', f'{duracao:.3f}', '-i', 'anullsrc=r=48000:cl=stereo']
            audio = video + 1
        pedacos.append({'video': video, 'audio': audio, 'cor': cor[fonte],
                        'inteiro': outra_orientacao(dimensoes[fonte], largura, altura)})
    comando += ['-filter_complex', filtro(pedacos, largura, altura, fps), '-map', '[v]', '-map', '[a]',
                '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-c:a', 'aac', '-b:a', '192k',
                '-movflags', '+faststart', os.fspath(destino)]
    resultado = executar(comando, execucao=execucao, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                         timeout=1800)
    if resultado.returncode:
        raise ErroFFmpeg(tr('montagem.falhou'), resultado.stderr)
    return {'duracao': round(sum(t['fim'] - t['inicio'] for t in trechos), 3), 'emendas': emendas(trechos),
            'largura': largura, 'altura': altura}
