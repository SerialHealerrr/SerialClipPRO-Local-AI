import threading
from core.textos import tr
from fastapi import APIRouter, HTTPException, BackgroundTasks, Query
from api.media import MediaResponse
from pydantic import BaseModel, Field
from typing import Literal

from core import efeitos, review, registro
from core.erros import ErroFFmpeg
from core.subtitles import LIMITE_TITULO
from api.models import StudioConfigRequest
from core.execution import reservar_manutencao, liberar_manutencao

router = APIRouter(prefix='/revisao')
lock = threading.Lock()
estado = {'executando': False, 'erro': None}


class Grupo(BaseModel):
    start: float = Field(ge=0, allow_inf_nan=False)
    end: float = Field(gt=0, allow_inf_nan=False)
    text: str = Field(min_length=1, max_length=500, pattern=r'^[^\r\n<>\{\}]+$')


class Efeito(BaseModel):
    tipo: Literal['velocidade', 'remover', 'replay', 'congelar', 'zoom', 'tremor', 'flash', 'escurecer', 'desfoque',
                  'glitch']
    inicio: float = Field(ge=0, allow_inf_nan=False)
    #: No congelar (um instante só), igual ao início.
    fim: float = Field(ge=0, allow_inf_nan=False)
    fator: float | None = Field(default=None, allow_inf_nan=False)
    intensidade: Literal['leve', 'medio', 'forte'] | None = None
    #: Velocidade em rampa (acelera e volta aos poucos).
    rampa: bool | None = None
    #: Congelar: quanto tempo a imagem fica parada.
    segundos: float | None = Field(default=None, allow_inf_nan=False)
    #: Zoom: ponto da tela para onde aproxima, em % do corte vertical.
    x: float | None = Field(default=None, ge=0, le=100, allow_inf_nan=False)
    y: float | None = Field(default=None, ge=0, le=100, allow_inf_nan=False)


class Edicao(BaseModel):
    revisao: int = Field(ge=0)
    legendas: list[Grupo] = Field(max_length=1000)
    #: Enquadramento individual deste corte; ausente mantém o da execução.
    enquadramento: StudioConfigRequest | None = None
    inicio: float | None = Field(default=None, ge=0, allow_inf_nan=False)
    fim: float | None = Field(default=None, gt=0, allow_inf_nan=False)
    #: Título deste corte (vazio = sem título); ausente mantém o salvo. Uma linha, sem comandos do ASS.
    titulo: str | None = Field(default=None, max_length=LIMITE_TITULO, pattern=r'^[^\r\n<>\{\}\\]*$')
    #: Altura (%) da legenda só neste corte; null volta ao padrão da Marca, ausente mantém a salva.
    altura_legenda: float | None = Field(default=None, ge=5, le=95, allow_inf_nan=False)
    #: Efeitos da aba ③, com os tempos do original da base; ausente mantém os salvos.
    efeitos: list[Efeito] | None = Field(default=None, max_length=60)


@router.get('/status')
def status():
    with lock:
        return dict(estado)


@router.get('/clips')
def clips():
    return review.listar()


def _preservar(entrada):
    """Preview do vídeo aberto no estúdio e os que ainda estão sendo gerados."""
    from api.routes import preview_lock, previews_ativos
    from core.pipeline import obter_chave_unica
    with preview_lock:
        ativos = set(previews_ativos)
    return (f'preview_{obter_chave_unica(entrada)}.mp4' if entrada and entrada.strip() else None), ativos


@router.get('/cache')
def cache(entrada: str | None = Query(None, max_length=4096)):
    from core import social
    # Cache dos sites da aba Social (só no app desktop): sai junto, e os logins ficam.
    from core.config import DATA_DIR
    from core.disco import espaco
    # O espaço livre vai junto: o indicador da barra lateral é medido nas mesmas horas que o Limpar cache.
    return {**review.estatisticas(*_preservar(entrada)), 'bytes_navegador': social.tamanho_cache_navegador(),
            'disco': espaco(DATA_DIR)}


@router.delete('/cache')
def limpar(entrada: str | None = Query(None, max_length=4096)):
    from core import social
    if not reservar_manutencao():
        raise HTTPException(409, tr('revisao.aguarde'))
    try:
        liberados = review.limpar(*_preservar(entrada)) + social.limpar_cache_navegador()
        return {'mensagem': tr('revisao.cache_limpo', mb=f'{liberados / 1024 / 1024:.1f}'),
                'bytes': liberados}
    finally:
        liberar_manutencao()


def dados(identificador):
    try:
        return review.carregar(identificador)
    except (OSError, ValueError) as erro:
        raise HTTPException(404, tr('revisao.sem_base')) from erro


@router.get('/clips/{identificador}')
def detalhe(identificador: str):
    return dados(identificador)


@router.get('/clips/{identificador}/onda')
def onda(identificador: str):
    """Onda do áudio do original, para a linha do tempo da aba ③ Efeitos."""
    dados(identificador)
    resultado = review.onda(identificador)
    return {'por_segundo': resultado['por_segundo'], 'picos': resultado['picos']}


@router.get('/clips/{identificador}/original')
def original(identificador: str):
    dados(identificador)
    return MediaResponse(review.pasta(identificador)/'original.mp4', media_type='video/mp4', headers={'Cache-Control': 'no-store'})


def executar(identificador, payload):
    try:
        review.aplicar(identificador, [g.model_dump() for g in payload.legendas], payload.revisao,
                       payload.enquadramento.model_dump() if payload.enquadramento else None,
                       inicio=payload.inicio, fim=payload.fim, titulo=payload.titulo,
                       altura_legenda=(payload.altura_legenda if 'altura_legenda' in payload.model_fields_set
                                       else ...),
                       efeitos=([e.model_dump(exclude_none=True) for e in payload.efeitos]
                                if payload.efeitos is not None else ...))
    except Exception as erro:
        if isinstance(erro, ErroFFmpeg):
            registro.erro('ffmpeg', f'Revisão: {erro}\n{erro.detalhe}')
        with lock:
            estado['erro'] = str(erro)
    finally:
        with lock:
            estado['executando'] = False
        liberar_manutencao()


@router.post('/clips/{identificador}')
def aplicar(identificador: str, payload: Edicao, tasks: BackgroundTasks):
    base = dados(identificador)
    try:
        inicio, fim = review.limites(base, payload.inicio, payload.fim)
        # Efeitos conferidos antes de começar: a frase do problema volta na hora, sem render.
        lista = base.get('efeitos', []) if payload.efeitos is None else [e.model_dump(exclude_none=True) for e in payload.efeitos]
        efeitos.validar(efeitos.ajustar(efeitos.normalizar(lista, base['duracao']), inicio, fim), inicio, fim)
    except ValueError as erro:
        raise HTTPException(422, str(erro)) from erro
    if not reservar_manutencao():
        raise HTTPException(409, tr('revisao.aguarde'))
    with lock:
        estado.update(executando=True, erro=None, id=identificador)
    tasks.add_task(executar, identificador, payload)
    return {'mensagem': tr('revisao.iniciada')}
