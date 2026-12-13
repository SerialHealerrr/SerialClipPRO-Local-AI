"""Vídeo do computador no player do Eu marco os trechos: o original inteiro, para marcar na linha do tempo.

A interface pede um endereço (POST) para o caminho escolhido e recebe uma chave aleatória; o player lê
o vídeo por essa chave (GET, em pedaços). Um site aberto no navegador não consegue pedir a chave (o POST
de outra origem é recusado) nem adivinhar uma, então não lê arquivos do computador por aqui.

Formato que o player não abre (HEVC/H.265 e 10 bits de celular, AVI, FLV): a pessoa pode pedir uma **cópia
leve** só para assistir e marcar (``/copia``). A cópia tem a mesma linha do tempo do original, e os cortes
continuam saindo do arquivo original.
"""
import hashlib
import os
import subprocess
import threading
from pathlib import Path
from collections import OrderedDict
from secrets import token_hex

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from api.media import MediaResponse
from api.routes import exigir_pedido_local
from core.textos import tr

router = APIRouter()

#: As mesmas extensões do seletor de vídeo do Windows (core/file_picker.py).
EXTENSOES_VIDEO = {'.mp4', '.mkv', '.mov', '.avi', '.webm', '.m4v', '.ts', '.flv'}
TIPOS = {'.mp4': 'video/mp4', '.m4v': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm',
         '.mkv': 'video/x-matroska', '.avi': 'video/x-msvideo', '.ts': 'video/mp2t', '.flv': 'video/x-flv'}
#: Só os mais recentes: trocar de vídeo várias vezes não acumula chaves.
MAXIMO_CHAVES = 8
#: Lado menor da cópia do player (px): leve de gerar e suficiente para achar o ponto do corte.
LADO_COPIA = 540

_lock = threading.Lock()
_chaves = OrderedDict()
#: Cópias do player por vídeo: {'estado': 'gerando' | 'pronta' | 'falhou', 'progresso': 0 a 100, ...}.
_copias = {}


class PedidoVideoLocal(BaseModel):
    caminho: str = Field(min_length=1, max_length=4096)


def _registrar(caminho):
    """A chave do caminho (a mesma, se já tiver uma), como a mais recente."""
    with _lock:
        chave = next((c for c, p in _chaves.items() if p == caminho), None) or token_hex(16)
        _chaves.pop(chave, None)
        _chaves[chave] = caminho
        while len(_chaves) > MAXIMO_CHAVES:
            _chaves.popitem(last=False)
    return chave


@router.post('/video-local')
def registrar_video_local(pedido: PedidoVideoLocal, request: Request):
    exigir_pedido_local(request)
    caminho = os.path.abspath(pedido.caminho.strip())
    if os.path.splitext(caminho)[1].lower() not in EXTENSOES_VIDEO:
        raise HTTPException(400, tr('video_local.nao_e_video'))
    if not os.path.isfile(caminho):
        raise HTTPException(404, tr('pipeline.arquivo_ausente', entrada=caminho))
    return {'url': f'/api/video-local/{_registrar(caminho)}'}


def _caminho_da_chave(chave):
    with _lock:
        caminho = _chaves.get(chave)
    if not caminho or not os.path.isfile(caminho):
        raise HTTPException(404, tr('video_local.indisponivel'))
    return caminho


def arquivo_da_copia(caminho):
    """Onde fica a cópia do player: no cache temporário, com nome que muda se o vídeo mudar."""
    from core.config import PASTA_TEMP
    info = os.stat(caminho)
    marca = f'{caminho}|{info.st_size}|{info.st_mtime_ns}'.encode('utf-8', errors='replace')
    return Path(PASTA_TEMP) / f'player_{hashlib.sha256(marca).hexdigest()[:24]}.mp4'


def comando_da_copia(caminho, destino, largura, altura, filtro_cor, progresso):
    """FFmpeg da cópia: SDR de 8 bits, lado menor até ``LADO_COPIA``, quadro-chave a cada ~1 s (o pular
    na barra responde rápido), som estéreo leve."""
    escala = min(1.0, LADO_COPIA / max(1, min(largura, altura)))
    w, h = max(2, round(largura * escala / 2) * 2), max(2, round(altura * escala / 2) * 2)
    return ['ffmpeg', '-y', '-nostats', '-progress', str(progresso), '-i', str(caminho), '-map', '0:v:0', '-map', '0:a:0?',
            '-vf', f'{filtro_cor},scale={w}:{h}', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '28', '-g', '30',
            '-c:a', 'aac', '-b:a', '96k', '-ac', '2', '-movflags', '+faststart', str(destino)]


def _gerar_copia(caminho, tarefa):
    from core import cores, registro
    from core.audio import medir_duracao
    from core.execution import executar_comando
    from core.pipeline import obter_dimensoes_video
    destino = arquivo_da_copia(caminho)
    provisorio = destino.with_suffix('.gerando.mp4')
    progresso = destino.with_suffix('.progresso.txt')
    try:
        duracao = medir_duracao(caminho) or 0
        sondar = lambda comando: executar_comando(comando, stdout=subprocess.PIPE, stderr=subprocess.PIPE,  # noqa: E731
                                                  text=True, timeout=30)

        def acompanhar(_decorrido):
            try:
                linhas = progresso.read_text(encoding='utf-8', errors='replace').splitlines()
                tempo = max((int(v) for k, _, v in (linha.partition('=') for linha in linhas)
                             if k == 'out_time_us' and v.strip().isdigit()), default=0) / 1e6
            except OSError:
                return
            if duracao:
                tarefa['progresso'] = min(99, int(tempo / duracao * 100))

        largura, altura = obter_dimensoes_video(caminho)
        resultado = executar_comando(
            comando_da_copia(caminho, provisorio, largura, altura, cores.filtro_do_arquivo(caminho, sondar), progresso),
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=4 * 3600,
            monitor=acompanhar, intervalo_monitor=1)
        if resultado.returncode:
            registro.aviso('ffmpeg', f'Cópia do player não gerada: {(resultado.stderr or "")[-500:]}')
            tarefa.update(estado='falhou', erro=tr('video_local.copia_falhou'))
            return
        os.replace(provisorio, destino)
        tarefa.update(estado='pronta', progresso=100, url=f'/api/video-local/{_registrar(str(destino))}')
    except Exception as erro:  # noqa: BLE001 - a tela mostra a frase; o detalhe vai para o log
        registro.aviso('ffmpeg', f'Cópia do player não gerada: {erro}')
        tarefa.update(estado='falhou', erro=tr('video_local.copia_falhou'))
    finally:
        provisorio.unlink(missing_ok=True)
        progresso.unlink(missing_ok=True)


def _situacao(tarefa):
    return {chave: tarefa[chave] for chave in ('estado', 'progresso', 'url', 'erro') if chave in tarefa}


@router.post('/video-local/{chave}/copia')
def preparar_copia(chave: str, request: Request):
    """Começa (ou reaproveita) a cópia leve do vídeo para o player; acompanhe pelo GET."""
    exigir_pedido_local(request)
    caminho = _caminho_da_chave(chave)
    destino = arquivo_da_copia(caminho)
    with _lock:
        tarefa = _copias.get(caminho)
        if tarefa and tarefa['estado'] == 'gerando':
            return _situacao(tarefa)
        if destino.is_file():
            tarefa = _copias[caminho] = {'estado': 'pronta', 'progresso': 100}
        else:
            tarefa = _copias[caminho] = {'estado': 'gerando', 'progresso': 0}
    if tarefa['estado'] == 'pronta':
        tarefa['url'] = f'/api/video-local/{_registrar(str(destino))}'
    else:
        threading.Thread(target=_gerar_copia, args=(caminho, tarefa), daemon=True, name='copia-player').start()
    return _situacao(tarefa)


@router.get('/video-local/{chave}/copia')
def situacao_da_copia(chave: str):
    caminho = _caminho_da_chave(chave)
    with _lock:
        tarefa = _copias.get(caminho)
    if not tarefa:
        raise HTTPException(404, tr('video_local.indisponivel'))
    return _situacao(tarefa)


@router.get('/video-local/{chave}')
def servir_video_local(chave: str):
    caminho = _caminho_da_chave(chave)
    tipo = TIPOS.get(os.path.splitext(caminho)[1].lower(), 'application/octet-stream')
    # MediaResponse: lê em pedaços sem segurar o arquivo aberto com o player pausado.
    return MediaResponse(caminho, media_type=tipo, headers={'Cache-Control': 'no-store'})
