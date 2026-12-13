import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

from fastapi import BackgroundTasks
from api import routes
from api.models import PipelineRequest
from core import pipeline


class TwitchPreviewTests(unittest.TestCase):
    def test_sem_duracao_extrai_um_trecho_de_30_minutos(self):
        with tempfile.TemporaryDirectory() as pasta:
            comandos = []
            def render(cmd, **kwargs):
                comandos.append(list(cmd))
                Path(cmd[-1]).write_bytes(b'preview')
            with patch.object(pipeline, 'PASTA_TEMP', pasta), patch.object(pipeline, 'obter_url_direta_cdn', return_value='cdn'), patch.object(pipeline, 'medir_duracao', return_value=None), patch.object(pipeline, 'executar_comando', side_effect=render), patch.object(pipeline, 'validar_video'):
                self.assertTrue(pipeline.gerar_preview_estudio('https://www.twitch.tv/videos/123', 'preview.mp4'))
            self.assertEqual(comandos[0][comandos[0].index('-ss') + 1], '00:30:00')
            self.assertEqual(comandos[0][comandos[0].index('-t') + 1], '60')

    def test_preview_junta_trechos_de_pontos_distantes_do_vod_em_qualquer_plataforma(self):
        for entrada in ('https://www.twitch.tv/videos/123', 'https://kick.com/canal/videos/abc'):
            with tempfile.TemporaryDirectory() as pasta:
                comandos = []
                def render(cmd, **kwargs):
                    comandos.append(list(cmd))
                    Path(cmd[-1]).write_bytes(b'preview')
                with patch.object(pipeline, 'PASTA_TEMP', pasta), patch.object(pipeline, 'obter_url_direta_cdn', return_value='cdn'),                         patch.object(pipeline, 'medir_duracao', return_value=37862.6),                         patch.object(pipeline, 'executar_comando', side_effect=render), patch.object(pipeline, 'validar_video'):
                    self.assertTrue(pipeline.gerar_preview_estudio(entrada, 'preview.mp4'))
                comando = comandos[0]
                inicios = [comando[i + 1] for i, valor in enumerate(comando) if valor == '-ss']
                self.assertEqual(inicios, ['3786.260', '9844.276', '15902.292', '21960.308', '28018.324', '34076.340'])
                self.assertEqual(comando.count('-i'), 6)
                self.assertEqual([comando[i + 1] for i, valor in enumerate(comando) if valor == '-t'], ['10'] * 6)
                self.assertIn('[0:v:0][1:v:0][2:v:0][3:v:0][4:v:0][5:v:0]concat=n=6:v=1:a=0,format=yuv420p[v]', comando)

    def test_falha_na_metade_tenta_o_ponto_antigo(self):
        with tempfile.TemporaryDirectory() as pasta:
            comandos = []
            def render(cmd, **kwargs):
                comandos.append(list(cmd))
                if len(comandos) == 1:
                    raise subprocess.CalledProcessError(1, 'ffmpeg')
                Path(cmd[-1]).write_bytes(b'preview')
            with patch.object(pipeline, 'PASTA_TEMP', pasta), patch.object(pipeline, 'obter_url_direta_cdn', return_value='cdn'),                     patch.object(pipeline, 'medir_duracao', return_value=7200),                     patch.object(pipeline, 'executar_comando', side_effect=render), patch.object(pipeline, 'validar_video'):
                self.assertTrue(pipeline.gerar_preview_estudio('https://www.twitch.tv/videos/123', 'preview.mp4'))
            # Trechos espalhados (o primeiro em 10%), depois a metade, depois o ponto antigo.
            self.assertEqual([c[c.index('-ss') + 1] for c in comandos], ['720.000', '3600.000'])

    def test_preview_travado_e_encerrado_e_a_proxima_tentativa_segue(self):
        with tempfile.TemporaryDirectory() as pasta:
            comandos = []
            def render(cmd, monitor=None, **kwargs):
                comandos.append(list(cmd))
                self.assertIn('-progress', cmd)
                self.assertIsNotNone(monitor)
                if len(comandos) == 1:
                    raise pipeline.SemAvanco('Sem avanço por 90s; FFmpeg encerrado')
                Path(cmd[-1]).write_bytes(b'preview')
            with patch.object(pipeline, 'PASTA_TEMP', pasta), patch.object(pipeline, 'obter_url_direta_cdn', return_value='cdn'),                     patch.object(pipeline, 'medir_duracao', return_value=7200),                     patch.object(pipeline, 'executar_comando', side_effect=render), patch.object(pipeline, 'validar_video'):
                self.assertTrue(pipeline.gerar_preview_estudio('https://www.twitch.tv/videos/123', 'preview.mp4'))
            self.assertEqual(len(comandos), 2)

    def test_todas_travadas_avisam_o_estudio(self):
        with tempfile.TemporaryDirectory() as pasta:
            motivos = []
            with patch.object(pipeline, 'PASTA_TEMP', pasta), patch.object(pipeline, 'obter_url_direta_cdn', return_value='cdn'),                     patch.object(pipeline, 'medir_duracao', return_value=None),                     patch.object(pipeline, 'executar_comando', side_effect=pipeline.SemAvanco('parado')):
                self.assertFalse(pipeline.gerar_preview_estudio('https://twitch.tv/videos/123', 'preview.mp4',
                                                                ao_falhar=motivos.append))
            self.assertEqual(len(motivos), 1)
            self.assertIn(str(pipeline.LIMITE_SEM_AVANCO_PREVIEW), motivos[0])

    def test_falha_nao_retorna_a_abertura(self):
        with tempfile.TemporaryDirectory() as pasta:
            with patch.object(pipeline, 'PASTA_TEMP', pasta), patch.object(pipeline, 'obter_url_direta_cdn', return_value='cdn'), patch.object(pipeline, 'medir_duracao', return_value=None), patch.object(pipeline, 'executar_comando', side_effect=subprocess.CalledProcessError(1, 'ffmpeg')) as comando:
                self.assertFalse(pipeline.gerar_preview_estudio('https://twitch.tv/videos/123', 'preview.mp4'))
                self.assertEqual(comando.call_count, 1)
                self.assertFalse((Path(pasta) / 'preview.mp4').exists())

    def test_cache_antigo_ignorado_pelas_duas_rotas(self):
        entrada = 'https://www.twitch.tv/videos/123'
        with tempfile.TemporaryDirectory() as pasta, patch.object(routes, 'PASTA_TEMP', pasta), patch.object(routes, 'previews_ativos', set()):
            (Path(pasta) / 'preview_twitch_123.mp4').write_bytes(b'antigo')
            tasks = BackgroundTasks()
            resposta = routes.disparar_geracao_preview(PipelineRequest(entrada=entrada), tasks)
            self.assertEqual(resposta['status'], 'processando')
            self.assertEqual(len(tasks.tasks), 1)
            self.assertEqual(json.loads(routes.get_frame_base(entrada).body)['tipo'], 'processando')
            novo = Path(resposta['preview_url']).name
            (Path(pasta) / novo).write_bytes(b'novo')
            self.assertEqual(json.loads(routes.get_frame_base(entrada).body)['url'], resposta['preview_url'])
            self.assertEqual(routes.disparar_geracao_preview(PipelineRequest(entrada=entrada), BackgroundTasks())['status'], 'sucesso')

if __name__ == '__main__':
    unittest.main()
