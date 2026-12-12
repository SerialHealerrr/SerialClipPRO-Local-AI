"""Tempo estimado da geração nesta máquina, para o card Estimado do Monitoramento."""
from typing import List, Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from core import estimativa
from core.context_pipeline import AMOSTRADOS
from core.plataformas import limpar_entrada, plataforma

router = APIRouter()


class Trecho(BaseModel):
    inicio: float = Field(ge=0, allow_inf_nan=False)
    fim: float = Field(ge=0, allow_inf_nan=False)


class PedidoEstimativa(BaseModel):
    entrada: str = Field(min_length=1, max_length=4096)
    modo_curadoria: Literal['hibrido', 'contexto', 'picos', 'manual'] = 'hibrido'
    max_cortes: int = Field(default=50, ge=1, le=50)
    ignorar_inicio_segundos: float = Field(default=0, ge=0, allow_inf_nan=False)
    trechos: List[Trecho] = Field(default_factory=list, max_length=50)


@router.post('/estimativa')
def estimar(pedido: PedidoEstimativa):
    """{'estimativa': {'minimo', 'maximo', 'cortes'} em segundos, ou None (sem histórico ou sem duração)."""
    entrada = limpar_entrada(pedido.entrada)
    if not entrada:
        return {'estimativa': None}
    modo = pedido.modo_curadoria
    if modo == 'manual':
        segundos = sum(max(0.0, t.fim - t.inicio) for t in pedido.trechos)
        return {'estimativa': estimativa.estimar(modo, plataforma(entrada) == 'arquivo', len(pedido.trechos),
                                                 segundos_dos_trechos=segundos)}
    duracao = estimativa.duracao_conhecida(entrada)
    ja_analisado = False
    if duracao and modo in AMOSTRADOS:
        from core.hybrid import cache_do_mapa
        ja_analisado = cache_do_mapa(entrada, duracao, pedido.ignorar_inicio_segundos).is_file()
    return {'estimativa': estimativa.estimar(modo, plataforma(entrada) == 'arquivo', pedido.max_cortes,
                                             duracao=duracao, ja_analisado=ja_analisado)}
