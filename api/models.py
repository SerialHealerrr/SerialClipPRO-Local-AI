from pydantic import BaseModel, Field, field_validator, model_validator
from typing import List, Literal
from core.textos import tr
from core.plataformas import limpar_entrada
# O formato do enquadramento mora no core: o pipeline valida com ele o que lê do disco.
from core.estudio import CropBox, StudioConfigRequest  # noqa: F401 - usados pelas rotas e testes

#: Trecho marcado à mão (Seleção dos cortes: "Eu marco os trechos"), em segundos do vídeo.
#: Duração entre 3 s e 3 min; cada trecho vira um corte.
DURACAO_TRECHO_MANUAL = (3.0, 180.0)


class TrechoManual(BaseModel):
    inicio: float = Field(ge=0, allow_inf_nan=False)
    fim: float = Field(gt=0, allow_inf_nan=False)
    #: Só com ``juntar``: o vídeo do computador de onde o trecho vem; ausente, o da entrada.
    fonte: str | None = Field(default=None, min_length=1, max_length=1000)

    @model_validator(mode='after')
    def duracao_valida(self):
        minimo, maximo = DURACAO_TRECHO_MANUAL
        if not minimo <= self.fim - self.inicio <= maximo:
            raise ValueError(tr('manual.duracao_invalida', minimo=int(minimo), maximo=int(maximo)))
        return self


class PipelineRequest(BaseModel):
    entrada: str = Field(min_length=1)
    max_cortes: int = Field(default=50, ge=1, le=50)
    ignorar_inicio_segundos: float = Field(default=0, ge=0, allow_inf_nan=False)
    modo_curadoria: Literal["hibrido", "contexto", "picos", "manual"] = "hibrido"
    #: Só no modo manual: os trechos que viram cortes (a IA não escolhe nada).
    trechos: List[TrechoManual] = Field(default_factory=list, max_length=50)
    #: Só no modo manual: os trechos, na ordem da lista, viram um corte só (core/montagem.py).
    juntar: bool = False
    limite_amostras: int = Field(default=40, ge=10, le=80)
    termos_jogo: str = Field(default="", max_length=500)
    idioma: Literal["pt", "en", "es", "fr", "de", "it", "ja", "ko", "auto"] = "pt"
    foco: str = Field(default="", max_length=500)

    @field_validator("entrada")
    @classmethod
    def limpar_entrada(cls, valor):
        valor = limpar_entrada(valor)
        if not valor:
            raise ValueError(tr('entrada.vazia'))
        return valor

    @model_validator(mode='after')
    def trechos_do_modo_manual(self):
        if self.modo_curadoria == 'manual' and not self.trechos:
            raise ValueError(tr('manual.sem_trechos'))
        if self.juntar and self.modo_curadoria == 'manual':
            from core import montagem
            montagem.conferir([t.model_dump() for t in self.trechos], self.entrada)
        elif any(t.fonte not in (None, self.entrada) for t in self.trechos):
            raise ValueError(tr('montagem.fonte_sem_juntar'))
        return self

class PlanosPreviewRequest(BaseModel):
    #: URL da mídia aberta no editor: o preview do estúdio ou o original de um corte da revisão.
    midia: str = Field(min_length=1, max_length=500)
    #: Áreas da tela dividida em edição (ainda não salvas), como em StudioConfigRequest.
    crop_esquerda: CropBox | None = None
    crop_direita: CropBox | None = None
    #: Webcam + conteúdo: o quadro desenhado é a referência para reencontrar a webcam em cada cena.
    layout_estudio: Literal["webcam", "react", "podcast"] = "podcast"
    crop_webcam: CropBox | None = None

class ExportRequest(BaseModel):
    videos: List[str]
