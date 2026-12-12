"""Texto da publicação de cada corte da Galeria: sugerir com o Ollama e salvar o que foi editado."""
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from api.routes import exigir_pedido_local
from core import publicacao
from core.erros import ErroEsperado

router = APIRouter()


class PedidoSugestao(BaseModel):
    nome: str = Field(min_length=5, max_length=260)
    termos: str = Field(default='', max_length=2000)


class PedidoSalvar(BaseModel):
    nome: str = Field(min_length=5, max_length=260)
    titulo: str = Field(default='', max_length=publicacao.LIMITE_TITULO)
    descricao: str = Field(default='', max_length=publicacao.LIMITE_DESCRICAO)
    hashtags: list[str] = Field(default_factory=list, max_length=30)


@router.get('/publicacao')
def ler(nome: str):
    """O texto salvo do corte; sem texto salvo, os campos vazios."""
    try:
        return publicacao.ler(nome) or publicacao.TextoPublicacao().model_dump()
    except ErroEsperado as erro:
        raise HTTPException(status_code=400, detail=str(erro)) from erro


@router.post('/publicacao/sugerir')
def sugerir(pedido: PedidoSugestao, request: Request):
    exigir_pedido_local(request)
    try:
        return publicacao.sugerir(pedido.nome, pedido.termos)
    except ErroEsperado as erro:
        raise HTTPException(status_code=409 if erro.categoria == 'ia' else 400, detail=str(erro)) from erro


@router.post('/publicacao/salvar')
def salvar(pedido: PedidoSalvar, request: Request):
    exigir_pedido_local(request)
    try:
        return publicacao.salvar(pedido.nome, pedido.model_dump(exclude={'nome'}))
    except ErroEsperado as erro:
        raise HTTPException(status_code=400, detail=str(erro)) from erro
