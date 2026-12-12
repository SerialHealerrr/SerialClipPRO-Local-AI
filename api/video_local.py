"""Vídeo do computador no player do Eu marco os trechos: o original inteiro, para marcar na linha do tempo.

A interface pede um endereço (POST) para o caminho escolhido e recebe uma chave aleatória; o player lê
o vídeo por essa chave (GET, em pedaços). Um site aberto no navegador não consegue pedir a chave (o POST
de outra origem é recusado) nem adivinhar uma, então não lê arquivos do computador por aqui.
"""
import os
import threading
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

_lock = threading.Lock()
_chaves = OrderedDict()


class PedidoVideoLocal(BaseModel):
    caminho: str = Field(min_length=1, max_length=4096)


@router.post('/video-local')
def registrar_video_local(pedido: PedidoVideoLocal, request: Request):
    exigir_pedido_local(request)
    caminho = os.path.abspath(pedido.caminho.strip())
    if os.path.splitext(caminho)[1].lower() not in EXTENSOES_VIDEO:
        raise HTTPException(400, tr('video_local.nao_e_video'))
    if not os.path.isfile(caminho):
        raise HTTPException(404, tr('pipeline.arquivo_ausente', entrada=caminho))
    with _lock:
        chave = next((c for c, p in _chaves.items() if p == caminho), None) or token_hex(16)
        _chaves.pop(chave, None)
        _chaves[chave] = caminho
        while len(_chaves) > MAXIMO_CHAVES:
            _chaves.popitem(last=False)
    return {'url': f'/api/video-local/{chave}'}


@router.get('/video-local/{chave}')
def servir_video_local(chave: str):
    with _lock:
        caminho = _chaves.get(chave)
    if not caminho or not os.path.isfile(caminho):
        raise HTTPException(404, tr('video_local.indisponivel'))
    tipo = TIPOS.get(os.path.splitext(caminho)[1].lower(), 'application/octet-stream')
    # MediaResponse: lê em pedaços sem segurar o arquivo aberto com o player pausado.
    return MediaResponse(caminho, media_type=tipo, headers={'Cache-Control': 'no-store'})
