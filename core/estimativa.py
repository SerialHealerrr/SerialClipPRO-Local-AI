"""Tempo estimado de uma geração nesta máquina, aprendido com as gerações anteriores.

Cada relatório de curadoria guarda os tempos por etapa (pipeline._fechar_relatorio). Daí saem duas
taxas, que mudam pouco de uma execução para outra no mesmo computador:

- extrair e renderizar custa um tanto por segundo de corte (o maior peso, e o mais estável);
- analisar custa um tanto por minuto de vídeo num vídeo novo, e quase nada num vídeo já analisado
  (mapa de áudio e amostras em cache).

Sem histórico do modo escolhido, ou sem a duração de um link (medida pelo preview do estúdio), não
há estimativa: a interface mostra o Total registrado, como antes.
"""
import json
import os
import statistics

from core import registro
from core.context_pipeline import AMOSTRADOS, REPORT_DIR
from core.plataformas import plataforma

#: Só as execuções mais recentes: a máquina, o modelo e os drivers mudam com o tempo.
EXECUCOES = 12
#: Duração média de um corte escolhido pela IA quando o histórico ainda não tem uma.
SEGUNDOS_POR_CORTE = 55
#: Folga para cima e para baixo da estimativa (a mesma máquina varia de uma execução para outra).
FOLGA = 0.15


def _execucao(dados):
    """Os números de um relatório concluído, ou None se ele não serve para estimar."""
    if not isinstance(dados, dict):
        return None
    tempos = dados.get('tempos_etapas') or {}
    cortes = [c for c in dados.get('selecionados') or [] if isinstance(c, dict)]
    segundos = sum(max(0.0, float(c.get('fim', 0)) - float(c.get('inicio', 0))) for c in cortes)
    extracao = dados.get('tempo_extracao_video')
    if (dados.get('resultado_pipeline') == 'cancelado' or not dados.get('videos') or segundos <= 0
            or extracao is None or 'renderizacao' not in tempos or 'analise_e_extracao' not in tempos):
        return None
    modo = dados.get('modo')
    return {
        'modo': modo,
        'arquivo': plataforma(str(dados.get('entrada') or '')) == 'arquivo',
        'duracao': dados.get('duracao') or 0,
        'do_cache': bool((dados.get(f'tempos_{modo}') or {}).get('mapa_do_cache')),
        'por_segundo_de_corte': (extracao + tempos['renderizacao']) / segundos,
        'analise': max(0.0, tempos.get('preparacao_origem', 0) + tempos['analise_e_extracao'] - extracao),
        'segundos_de_corte': segundos,
        'cortes': len(cortes),
    }


def historico(limite=EXECUCOES):
    """As execuções concluídas mais recentes desta máquina, da mais nova para a mais antiga."""
    try:
        arquivos = sorted((p for p in REPORT_DIR.glob('*.json') if not p.name.endswith('_amostras.json')),
                          key=lambda p: p.stat().st_mtime, reverse=True)
    except OSError:
        return []
    execucoes = []
    for arquivo in arquivos:
        try:
            item = _execucao(json.loads(arquivo.read_text(encoding='utf-8')))
        except (OSError, ValueError, TypeError) as erro:
            registro.atividade('pipeline', f"Estimativa: relatório ignorado ({arquivo.name}: {erro})")
            continue
        if item:
            execucoes.append(item)
            if len(execucoes) >= limite:
                break
    return execucoes


def _mediana(valores):
    valores = [v for v in valores if v is not None]
    return statistics.median(valores) if valores else None


def _preferir(execucoes, **filtro):
    """As que batem com o filtro; sem nenhuma, todas (melhor uma taxa parecida que nenhuma)."""
    iguais = [e for e in execucoes if all(e[k] == v for k, v in filtro.items())]
    return iguais or execucoes


def estimar(modo, arquivo, max_cortes, duracao=None, segundos_dos_trechos=None, ja_analisado=False, execucoes=None):
    """Segundos previstos para a geração inteira, com a folga: {'minimo', 'maximo', 'cortes'}; ou None.

    ``segundos_dos_trechos``: no modo manual, a soma dos trechos marcados. ``ja_analisado``: o mapa de
    áudio deste vídeo está em cache (só Híbrido e Picos).
    """
    execucoes = historico() if execucoes is None else execucoes
    if not execucoes:
        return None
    taxa = _mediana(e['por_segundo_de_corte'] for e in _preferir(execucoes, arquivo=arquivo))
    if modo == 'manual':
        if not segundos_dos_trechos:
            return None
        segundos_de_corte, cortes = segundos_dos_trechos, max_cortes
        manuais = [e for e in execucoes if e['modo'] == 'manual']
        # A análise do manual é só transcrever os trechos: proporcional ao tamanho deles.
        analise = segundos_de_corte * (_mediana(e['analise'] / e['segundos_de_corte'] for e in manuais) or 0.05)
    else:
        do_modo = [e for e in execucoes if e['modo'] == modo]
        if not do_modo or not duracao:
            return None
        media = _mediana(e['segundos_de_corte'] / e['cortes'] for e in execucoes if e['modo'] != 'manual')
        # Num vídeo curto a IA acha menos momentos que o limite: vale a maior densidade já vista
        # (cortes por minuto de vídeo), que só fica abaixo do limite quando o vídeo é curto.
        densidade = max((e['cortes'] / (e['duracao'] / 60) for e in do_modo if e['duracao'] > 0), default=None)
        cortes = min(max_cortes, max(1, round(duracao / 60 * densidade))) if densidade else max_cortes
        segundos_de_corte = cortes * (media or SEGUNDOS_POR_CORTE)
        if ja_analisado and modo in AMOSTRADOS:
            analise = _mediana(e['analise'] for e in do_modo if e['do_cache'])
            if analise is None:
                analise = min(e['analise'] for e in do_modo)
        else:
            novos = [e for e in do_modo if not e['do_cache'] and e['duracao'] > 0]
            if not novos:
                return None
            analise = duracao / 60 * _mediana(e['analise'] / (e['duracao'] / 60) for e in _preferir(novos, arquivo=arquivo))
    total = analise + segundos_de_corte * taxa
    return {'minimo': round(total * (1 - FOLGA)), 'maximo': round(total * (1 + FOLGA)), 'cortes': cortes}


def duracao_conhecida(entrada):
    """Duração do vídeo sem resolver link: do arquivo pelo ffprobe, de um link pelo preview do estúdio."""
    from core.audio import medir_duracao
    from core.pipeline import arquivo_duracao, obter_chave_unica
    if plataforma(entrada) == 'arquivo':
        return medir_duracao(entrada) if os.path.isfile(entrada) else None
    try:
        with open(arquivo_duracao(f'preview_{obter_chave_unica(entrada)}.mp4'), encoding='utf-8') as arquivo:
            valor = json.load(arquivo).get('duracao')
        return float(valor) if valor and float(valor) > 0 else None
    except (OSError, ValueError, TypeError):
        return None
