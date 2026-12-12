"""Seleção dos cortes "Eu marco os trechos": sem IA, cada trecho marcado vira um corte.

A fala dos trechos é transcrita (legenda); vídeo sem áudio é aceito e o corte ganha silêncio.
"""
import contextlib
import io
import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from core import context_pipeline
from core.erros import ErroEsperado
from core.execution import Execucao


class PedidoManualTests(unittest.TestCase):
    def setUp(self):
        from api import routes
        app = FastAPI()
        app.include_router(routes.router)
        self.client = TestClient(app)
        self.routes = routes

    def pedir(self, **corpo):
        with patch.object(self.routes, 'executar_pipeline_background') as executar, \
                patch.object(self.routes, 'reservar_execucao', return_value=object()), \
                patch.object(self.routes, 'finalizar_execucao'):
            resposta = self.client.post('/iniciar-pipeline', json={'entrada': 'C:/videos/tour.mp4', **corpo})
        return resposta, executar

    def test_modo_manual_exige_trechos_validos(self):
        for trechos in ([], [{'inicio': 10, 'fim': 11}], [{'inicio': 10, 'fim': 300}], [{'inicio': 20, 'fim': 10}]):
            with self.subTest(trechos=trechos):
                resposta, executar = self.pedir(modo_curadoria='manual', trechos=trechos)
                self.assertEqual(resposta.status_code, 422)
                executar.assert_not_called()

    def test_trechos_vao_ao_pipeline_so_no_modo_manual(self):
        trechos = [{'inicio': 62.5, 'fim': 100}]
        resposta, executar = self.pedir(modo_curadoria='manual', trechos=trechos)
        self.assertEqual(resposta.status_code, 200, resposta.text)
        self.assertEqual(executar.call_args.kwargs['trechos'], [{'inicio': 62.5, 'fim': 100.0}])
        _, executar = self.pedir(modo_curadoria='hibrido', trechos=trechos)
        self.assertIsNone(executar.call_args.kwargs['trechos'])


class TrechosManuaisTests(unittest.TestCase):
    def preparar(self, trechos, duracao=600., com_audio=True):
        chamadas = []

        def transcrever(modelo, fonte, janela, arquivo, execucao, termos, tempos, idioma='pt'):
            chamadas.append(janela)
            return {'segmentos': [{'palavras': [{'start': .5, 'end': 1., 'word': 'oi'}]}]}

        with patch('core.audio.medir_duracao', return_value=duracao), \
                patch('core.hybrid._transcrever_amostra', side_effect=transcrever), \
                patch('core.whisper.carregar_modelo', return_value='modelo') as carregar, \
                patch.object(context_pipeline, 'atualizar_estado'):
            transcricao, resultado = context_pipeline.trechos_manuais(
                trechos, 'audio', 'video', tempfile.gettempdir(), Execucao(), '', 'pt', com_audio)
        return transcricao, resultado, chamadas, carregar

    def test_ordena_transcreve_so_os_trechos_e_resume(self):
        transcricao, resultado, chamadas, _ = self.preparar([{'inicio': 300, 'fim': 330}, {'inicio': 10, 'fim': 40}])
        self.assertEqual([(s['inicio'], s['fim'], s['amostra']) for s in resultado['selecionados']],
                         [(10, 40, 0), (300, 330, 1)])
        self.assertEqual(chamadas, [{'inicio': 10, 'fim': 40}, {'inicio': 300, 'fim': 330}])
        # Palavras no tempo do vídeo, com a amostra do trecho (a legenda de cada corte pega só as dele).
        self.assertEqual([(p['start'], p['amostra']) for p in transcricao['palavras']], [(10.5, 0), (300.5, 1)])
        self.assertEqual(transcricao['amostragem'], [{'inicio': 10, 'fim': 40}, {'inicio': 300, 'fim': 330}])
        self.assertEqual(resultado['resumo_curadoria']['situacao'], 'manual')
        self.assertEqual(resultado['resumo_curadoria']['selecionados'], 2)

    def test_sem_audio_nao_carrega_o_whisper(self):
        transcricao, resultado, chamadas, carregar = self.preparar([{'inicio': 10, 'fim': 40}], com_audio=False)
        carregar.assert_not_called()
        self.assertEqual((chamadas, transcricao['palavras'], transcricao['amostragem']), ([], [], []))
        self.assertEqual(len(resultado['selecionados']), 1)

    def test_trecho_alem_do_fim_e_recusado_com_a_duracao(self):
        with self.assertRaises(ErroEsperado) as erro:
            self.preparar([{'inicio': 10, 'fim': 40}, {'inicio': 590, 'fim': 640}], duracao=600.)
        self.assertIn('2', str(erro.exception))
        self.assertIn('10:00', str(erro.exception))


@unittest.skipUnless(shutil.which('ffmpeg'), 'FFmpeg ausente')
class VideoMudoRealTests(unittest.TestCase):
    """Vídeo de celular sem áudio: o trecho sai com uma faixa de silêncio, na duração marcada."""

    def test_trecho_de_video_sem_audio_ganha_silencio(self):
        with tempfile.TemporaryDirectory() as pasta, contextlib.ExitStack() as pilha:
            fonte = str(Path(pasta) / 'mudo.mp4')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30:d=30',
                            '-c:v', 'libx264', '-preset', 'ultrafast', fonte], check=True, capture_output=True, timeout=60)
            pilha.enter_context(patch.object(context_pipeline, 'REPORT_DIR', Path(pasta)))
            pilha.enter_context(patch.object(context_pipeline, 'atualizar_estado'))
            pilha.enter_context(contextlib.redirect_stdout(io.StringIO()))
            cortes = context_pipeline.preparar_cortes_contextuais(
                fonte, fonte, fonte, pasta, 1, Execucao(), 0, '', modo='manual',
                trechos=[{'inicio': 20.0, 'fim': 26.0}])
            self.assertEqual(len(cortes), 1)
            self.assertEqual(cortes[0]['palavras'], [])
            probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,duration',
                                    '-of', 'json', cortes[0]['trecho_path']], check=True, capture_output=True,
                                   text=True, timeout=20)
            fluxos = {s['codec_type']: s for s in json.loads(probe.stdout)['streams']}
            self.assertEqual(set(fluxos), {'video', 'audio'})
            for fluxo in fluxos.values():
                self.assertAlmostEqual(float(fluxo['duration']), 6.0, delta=.15)
            # A margem da Revisão (15 s antes, 4 s depois: o vídeo acaba em 30 s) também tem áudio.
            ampliado = cortes[0]['reserva_origem']['ampliado']
            probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type',
                                    '-of', 'csv=p=0', ampliado], check=True, capture_output=True, text=True, timeout=20)
            self.assertIn('audio', probe.stdout)


if __name__ == '__main__':
    unittest.main()
