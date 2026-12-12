import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from api import estimativa as api_estimativa
from core import estimativa

LINK = 'https://www.twitch.tv/videos/123'


def relatorio(modo='hibrido', entrada=LINK, duracao=4708, cortes=32, segundos=53, cache=False, extracao=572,
              render=460, analise_e_extracao=798, preparacao=8, resultado='Pipeline Concluído com Sucesso!'):
    return {'entrada': entrada, 'modo': modo, 'duracao': duracao, 'resultado_pipeline': resultado,
            'selecionados': [{'inicio': 100.0 * i, 'fim': 100.0 * i + segundos} for i in range(cortes)],
            'videos': [f'/videos/c_{i}.mp4' for i in range(cortes)], 'tempo_extracao_video': extracao,
            f'tempos_{modo}': {'mapa_do_cache': cache},
            'tempos_etapas': {'preparacao_origem': preparacao, 'analise_e_extracao': analise_e_extracao, 'renderizacao': render}}


class EstimativaTests(unittest.TestCase):
    """Previsão do tempo pela história desta máquina: por segundo de corte e por minuto de análise."""

    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        p = patch('core.estimativa.REPORT_DIR', Path(self.pasta.name))
        p.start()
        self.addCleanup(p.stop)

    def gravar(self, nome, dados, idade=0):
        caminho = Path(self.pasta.name) / nome
        caminho.write_text(json.dumps(dados), encoding='utf-8')
        os.utime(caminho, (1_000_000 - idade, 1_000_000 - idade))

    def test_sem_historico_nao_ha_estimativa(self):
        self.assertIsNone(estimativa.estimar('hibrido', False, 20, duracao=3600))

    def test_le_so_execucoes_concluidas(self):
        self.gravar('a.json', relatorio())
        self.gravar('a_amostras.json', [{'id': 1}])
        self.gravar('b.json', relatorio(resultado='cancelado'))
        self.gravar('c.json', {'modo': 'hibrido', 'estado': 'transcrevendo'})
        self.gravar('d.json', '{quebrado')
        (Path(self.pasta.name) / 'e.json').write_text('{quebrado', encoding='utf-8')
        historico = estimativa.historico()
        self.assertEqual(len(historico), 1)
        self.assertAlmostEqual(historico[0]['por_segundo_de_corte'], (572 + 460) / (32 * 53))
        self.assertEqual(historico[0]['analise'], 8 + 798 - 572)

    def test_video_novo_soma_analise_por_minuto_e_cortes(self):
        execucoes = estimativa.historico() or [estimativa._execucao(relatorio())]
        r = estimativa.estimar('hibrido', False, 50, duracao=4708, execucoes=execucoes)
        # 234 s de análise + 32 cortes de 53 s a ~0,61 s/s = ~1266 s; folga de 15 % para cada lado.
        self.assertEqual(r['cortes'], 32)
        total = 234 + 32 * 53 * (572 + 460) / (32 * 53)
        self.assertEqual((r['minimo'], r['maximo']), (round(total * 0.85), round(total * 1.15)))

    def test_video_curto_tem_menos_cortes_que_o_limite(self):
        execucoes = [estimativa._execucao(relatorio())]
        r = estimativa.estimar('hibrido', False, 50, duracao=1045, execucoes=execucoes)
        self.assertEqual(r['cortes'], round(1045 / 60 * 32 / (4708 / 60)))
        self.assertEqual(estimativa.estimar('hibrido', False, 3, duracao=4708, execucoes=execucoes)['cortes'], 3)

    def test_video_ja_analisado_usa_a_analise_do_cache(self):
        execucoes = [estimativa._execucao(relatorio()),
                     estimativa._execucao(relatorio(cache=True, analise_e_extracao=580, preparacao=4))]
        novo = estimativa.estimar('hibrido', False, 32, duracao=4708, execucoes=execucoes)
        cache = estimativa.estimar('hibrido', False, 32, duracao=4708, ja_analisado=True, execucoes=execucoes)
        self.assertLess(cache['maximo'], novo['maximo'])

    def test_sem_duracao_ou_sem_o_modo_no_historico_nao_estima(self):
        execucoes = [estimativa._execucao(relatorio())]
        self.assertIsNone(estimativa.estimar('hibrido', False, 20, duracao=None, execucoes=execucoes))
        self.assertIsNone(estimativa.estimar('contexto', False, 20, duracao=3600, execucoes=execucoes))

    def test_manual_pelo_tamanho_dos_trechos(self):
        execucoes = [estimativa._execucao(relatorio(modo='manual', entrada='C:/v.mp4', duracao=0, cortes=10, segundos=30,
                                                    extracao=40, render=33, analise_e_extracao=55.3, preparacao=0.1))]
        r = estimativa.estimar('manual', True, 10, segundos_dos_trechos=300, execucoes=execucoes)
        self.assertEqual(r['cortes'], 10)
        self.assertTrue(70 <= r['minimo'] <= r['maximo'] <= 110, r)
        self.assertIsNone(estimativa.estimar('manual', True, 0, segundos_dos_trechos=0, execucoes=execucoes))

    def test_rota_usa_duracao_do_preview_e_o_cache_do_mapa(self):
        app = FastAPI()
        app.include_router(api_estimativa.router, prefix='/api')
        cliente = TestClient(app)
        self.gravar('a.json', relatorio())
        self.gravar('b.json', relatorio(cache=True, analise_e_extracao=580, preparacao=4), idade=10)
        corpo = {'entrada': LINK, 'modo_curadoria': 'hibrido', 'max_cortes': 32, 'ignorar_inicio_segundos': 600}
        with patch('core.estimativa.duracao_conhecida', return_value=None):
            self.assertIsNone(cliente.post('/api/estimativa', json=corpo).json()['estimativa'])
        with patch('core.estimativa.duracao_conhecida', return_value=4708), \
                patch('core.hybrid.cache_do_mapa', return_value=Path(self.pasta.name) / 'nao_existe.json'):
            novo = cliente.post('/api/estimativa', json=corpo).json()['estimativa']
        with patch('core.estimativa.duracao_conhecida', return_value=4708), \
                patch('core.hybrid.cache_do_mapa', return_value=Path(self.pasta.name) / 'a.json'):
            cache = cliente.post('/api/estimativa', json=corpo).json()['estimativa']
        self.assertLess(cache['maximo'], novo['maximo'])

    def test_duracao_do_link_vem_do_preview(self):
        with tempfile.TemporaryDirectory() as temp, patch('core.pipeline.PASTA_TEMP', temp):
            from core.pipeline import arquivo_duracao, obter_chave_unica
            self.assertIsNone(estimativa.duracao_conhecida(LINK))
            with open(arquivo_duracao(f'preview_{obter_chave_unica(LINK)}.mp4'), 'w', encoding='utf-8') as arquivo:
                json.dump({'duracao': 4708.5}, arquivo)
            self.assertEqual(estimativa.duracao_conhecida(LINK), 4708.5)
        self.assertIsNone(estimativa.duracao_conhecida('C:/nao/existe.mp4'))


if __name__ == '__main__':
    unittest.main()
