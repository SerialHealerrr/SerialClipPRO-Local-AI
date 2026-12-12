"""Espaço em disco: conferir antes de uma execução e reconhecer o disco cheio no meio dela.

Medido no app instalado (12/2026): cada corte final ocupa ~95 MB e a base de Revisão dele ~146 MB,
além do temporário da extração (apagado ao fim). Com menos de ``ESPACO_MINIMO`` livre, uma execução
não chega a poucos cortes; acima disso, se o disco encher no meio, os cortes prontos ficam e a frase
é a mesma, em vez do erro técnico do Python, do yt-dlp ou do FFmpeg.
"""
import errno
import os
import shutil

from core import interface
from core.erros import ErroEsperado
from core.textos import tr

ESPACO_MINIMO = 2 * 1024 ** 3
#: Abaixo disto, o indicador da barra lateral avisa: cabem poucas dezenas de cortes (~240 MB cada).
ESPACO_ATENCAO = 10 * 1024 ** 3

#: Windows: ERROR_HANDLE_DISK_FULL (39) e ERROR_DISK_FULL (112).
_WINERRORS_DISCO_CHEIO = {39, 112}
_TEXTOS_DISCO_CHEIO = ('no space left on device', 'not enough space on the disk', 'disk full')


def gigabytes(total_bytes):
    """Tamanho em GB com uma casa, com a vírgula decimal em português."""
    texto = f"{total_bytes / 1024 ** 3:.1f}"
    return texto if interface.idioma() == 'en' else texto.replace('.', ',')


def espaco(pasta):
    """Livre e total do disco da pasta, para o indicador da barra lateral; None se não der para medir."""
    try:
        uso = shutil.disk_usage(pasta)
    except OSError:
        return None
    return {'livre': uso.free, 'total': uso.total, 'unidade': os.path.splitdrive(os.path.abspath(pasta))[0],
            'minimo': ESPACO_MINIMO, 'atencao': ESPACO_ATENCAO}


def conferir_espaco(pasta, minimo=ESPACO_MINIMO):
    """Levanta ``ErroEsperado`` com uma frase clara se a pasta tiver menos que ``minimo`` bytes livres.

    Sem conseguir medir (pasta de rede, permissão), segue: a falha real, se houver, aparece depois.
    """
    try:
        livre = shutil.disk_usage(pasta).free
    except OSError:
        return
    if livre < minimo:
        raise ErroEsperado(tr('disco.pouco_espaco', livre=gigabytes(livre), minimo=gigabytes(minimo)),
                           categoria='arquivos')


def eh_disco_cheio(erro):
    """True se a falha (ou uma causa dela) foi falta de espaço em disco."""
    vistos = set()
    while erro is not None and id(erro) not in vistos:
        vistos.add(id(erro))
        if isinstance(erro, OSError) and (erro.errno == errno.ENOSPC
                                          or getattr(erro, 'winerror', None) in _WINERRORS_DISCO_CHEIO):
            return True
        texto = f"{erro} {getattr(erro, 'detalhe', '') or ''}".lower()
        if any(trecho in texto for trecho in _TEXTOS_DISCO_CHEIO):
            return True
        erro = erro.__cause__ or erro.__context__
    return False
