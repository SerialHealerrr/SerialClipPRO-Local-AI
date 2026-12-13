"""Cor do vídeo de entrada: tudo o que o app grava sai em 8 bits e cores normais (SDR, BT.709).

Celular costuma gravar em 10 bits e, com HDR ligado (padrão no iPhone), em HLG ou PQ. Sem conversão:
- 10 bits viram H.264 "High 10", que o player do app (WebView2) não abre e que os codificadores da placa
  de vídeo (AMD, Intel) recusam;
- HDR gravado como se fosse SDR sai acinzentado, sem contraste.

A conversão acontece uma vez, onde o vídeo do computador entra (extração dos trechos, montagem, prévia do
estúdio e cópia do player); daí em diante todo arquivo do app já está em SDR de 8 bits.
"""
import functools
import json
import subprocess

from core import registro

#: Marcas de transferência HDR que o ffprobe mostra: HLG e PQ (HDR10, Dolby Vision).
HDR = ('arib-std-b67', 'smpte2084')
#: Sempre no fim: 8 bits, o formato que todos os codificadores e o player aceitam.
OITO_BITS = 'format=yuv420p'


def _sondar(comando):
    from core.execution import executar_comando
    return executar_comando(comando, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=30)


def perfil(caminho, executar=None):
    """A transferência HDR do vídeo ('arib-std-b67' ou 'smpte2084') ou None (SDR ou sem como medir)."""
    executar = executar or _sondar
    try:
        resultado = executar(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                              'stream=color_transfer', '-of', 'json', str(caminho)])
        fluxo = (json.loads(getattr(resultado, 'stdout', '') or '{}').get('streams') or [{}])[0]
    except (OSError, ValueError, AttributeError, TypeError, subprocess.SubprocessError):
        return None
    transferencia = fluxo.get('color_transfer')
    return transferencia if transferencia in HDR else None


@functools.lru_cache(maxsize=1)
def tem_zscale():
    """O FFmpeg instalado tem o zscale (libzimg)? As versões do gyan.dev têm; um FFmpeg antigo pode não ter."""
    from core.execution import executar_comando
    try:
        resultado = executar_comando(['ffmpeg', '-hide_banner', '-filters'], stdout=subprocess.PIPE,
                                     stderr=subprocess.PIPE, text=True, timeout=15)
    except Exception:  # noqa: BLE001 - sem medir, vale o caminho que não depende dele
        return False
    return any(linha.split()[1:2] == ['zscale'] for linha in (resultado.stdout or '').splitlines())


def filtro_sdr(transferencia):
    """Filtros (sem vírgula nas pontas) que deixam o vídeo em SDR de 8 bits.

    HDR com zscale: linear, tonemap (hable, que guarda o detalhe das luzes) e de volta em BT.709. Sem zscale:
    o filtro colorspace do próprio FFmpeg troca as cores do BT.2020 pelas do BT.709, sem tonemap (menos fiel
    nas luzes, mas sem o cinza). SDR: só os 8 bits.
    """
    if not transferencia:
        return OITO_BITS
    if tem_zscale():
        return (f'zscale=tin={transferencia}:pin=bt2020:min=bt2020nc:rin=tv:t=linear:npl=100,format=gbrpf32le,'
                'zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,' + OITO_BITS)
    registro.aviso('ffmpeg', 'Vídeo HDR e FFmpeg sem zscale: cores convertidas sem tonemap.')
    return 'colorspace=all=bt709:iall=bt2020:itrc=bt2020-10:fast=1,' + OITO_BITS


def filtro_do_arquivo(caminho, executar=None):
    """``filtro_sdr`` do vídeo em ``caminho``: mede a cor e devolve os filtros."""
    return filtro_sdr(perfil(caminho, executar))
