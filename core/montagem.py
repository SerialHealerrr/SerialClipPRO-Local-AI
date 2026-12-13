"""Juntar trechos num vídeo só (Meus trechos, com "Juntar os trechos num vídeo só").

Os trechos podem vir de vídeos diferentes do computador. Cada um é recortado do próprio vídeo, normalizado
(tamanho e fps do primeiro vídeo, áudio estéreo a 48 kHz; vídeo mudo ganha silêncio) e emendado na ordem da
lista. O pipeline então segue como no Meus trechos de sempre, sobre a montagem e com um trecho único do começo
ao fim: legenda, enquadramento, marca e base da Revisão funcionam sem mudança.

As **emendas** (onde um pedaço encontra o outro, em segundos da montagem) vão para a base da Revisão, e a aba
③ Efeitos as marca na linha do tempo para receber uma transição.
"""
import os
import subprocess

from core.textos import tr

#: Vídeos diferentes numa montagem.
MAXIMO_VIDEOS = 5
#: Duração total da montagem (s): o mesmo limite de um trecho do Meus trechos.
DURACAO_MAXIMA = 180.0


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


def filtro(pedacos, largura, altura, fps):
    """Filtro do FFmpeg que normaliza e emenda; ``pedacos`` são (índice da entrada de vídeo, índice do áudio).

    O áudio de cada pedaço é a trilha do próprio vídeo ou uma entrada de silêncio do tamanho dele.
    """
    partes, rotulos = [], []
    for n, (video, audio) in enumerate(pedacos):
        partes.append(f'[{video}:v]scale={largura}:{altura}:force_original_aspect_ratio=increase,'
                      f'crop={largura}:{altura},setsar=1,fps={fps},format=yuv420p,setpts=PTS-STARTPTS[v{n}]')
        partes.append(f'[{audio}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,'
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
    primeiro = caminhos[trechos[0].get('fonte') or entrada]
    largura, altura = (valor // 2 * 2 for valor in obter_dimensoes_video(primeiro, execucao))
    fps = taxa_de_quadros(primeiro, lambda comando: executar(comando, execucao=execucao, stdout=subprocess.PIPE,
                                                             stderr=subprocess.PIPE, text=True))
    com_audio = {fonte: tem_trilha(caminho, 'a', execucao) for fonte, caminho in caminhos.items()}
    comando, pedacos = ['ffmpeg', '-y', '-nostats'], []
    for trecho in trechos:
        fonte = trecho.get('fonte') or entrada
        duracao = trecho['fim'] - trecho['inicio']
        video = comando.count('-i')   # índice desta entrada: uma por "-i" até aqui
        comando += ['-ss', f"{trecho['inicio']:.3f}", '-t', f'{duracao:.3f}', '-i', caminhos[fonte]]
        if com_audio[fonte]:
            pedacos.append((video, video))
        else:
            comando += ['-f', 'lavfi', '-t', f'{duracao:.3f}', '-i', 'anullsrc=r=48000:cl=stereo']
            pedacos.append((video, video + 1))
    comando += ['-filter_complex', filtro(pedacos, largura, altura, fps), '-map', '[v]', '-map', '[a]',
                '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-c:a', 'aac', '-b:a', '192k',
                '-movflags', '+faststart', os.fspath(destino)]
    resultado = executar(comando, execucao=execucao, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                         timeout=1800)
    if resultado.returncode:
        raise ErroFFmpeg(tr('montagem.falhou'), resultado.stderr)
    return {'duracao': round(sum(t['fim'] - t['inicio'] for t in trechos), 3), 'emendas': emendas(trechos),
            'largura': largura, 'altura': altura}
