"""Juntar os trechos num vídeo só: trechos de um ou mais vídeos, na ordem da lista, viram um corte."""
import json
import shutil
import subprocess
import tempfile
from pathlib import Path
from unittest import TestCase, skipUnless
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

from core import montagem
from core.execution import executar_comando
from core.textos import tr


class RegrasTests(TestCase):
    def setUp(self):
        idioma = patch('core.interface.idioma', return_value='pt-BR')
        idioma.start()
        self.addCleanup(idioma.stop)

    def test_fontes_e_emendas_na_ordem_da_lista(self):
        trechos = [{'inicio': 10, 'fim': 13}, {'inicio': 2, 'fim': 5.5, 'fonte': 'b.mp4'}, {'inicio': 30, 'fim': 32, 'fonte': 'a.mp4'}]
        self.assertEqual(montagem.fontes(trechos, 'a.mp4'), ['a.mp4', 'b.mp4'])
        self.assertEqual(montagem.emendas(trechos), [3.0, 6.5])
        self.assertEqual(montagem.emendas(trechos[:1]), [])

    def test_conferir_recusa_videos_demais_e_montagem_longa(self):
        muitos = [{'inicio': 0, 'fim': 3, 'fonte': f'{n}.mp4'} for n in range(6)]
        with self.assertRaises(ValueError) as erro:
            montagem.conferir(muitos, 'x.mp4')
        self.assertEqual(str(erro.exception), tr('montagem.videos_demais', maximo=5))
        longos = [{'inicio': 0, 'fim': 100}, {'inicio': 200, 'fim': 290}]
        with self.assertRaises(ValueError) as erro:
            montagem.conferir(longos, 'x.mp4')
        self.assertEqual(str(erro.exception), tr('montagem.longa_demais', maximo=3))
        montagem.conferir([{'inicio': 0, 'fim': 90}, {'inicio': 200, 'fim': 290}], 'x.mp4')

    def test_trecho_alem_do_fim_do_proprio_video_e_recusado(self):
        from core.erros import ErroEsperado
        trechos = [{'inicio': 0, 'fim': 50}, {'inicio': 20, 'fim': 40, 'fonte': 'C:/v/b.mp4'}]
        duracoes = {'C:/v/a.mp4': 600., 'C:/v/b.mp4': 30.}
        with patch('core.audio.medir_duracao', side_effect=lambda caminho, execucao=None: duracoes[caminho]):
            with self.assertRaises(ErroEsperado) as erro:
                montagem.conferir_fins(trechos, 'C:/v/a.mp4', {f: f for f in duracoes})
            self.assertIn('b.mp4', str(erro.exception))
            self.assertIn('trecho(s) 2 ', str(erro.exception))
            duracoes['C:/v/b.mp4'] = 40.
            montagem.conferir_fins(trechos, 'C:/v/a.mp4', {f: f for f in duracoes})

    def test_filtro_normaliza_cada_pedaco_e_emenda(self):
        filtro = montagem.filtro([{'video': 0, 'audio': 0}, {'video': 1, 'audio': 2, 'cor': 'zscale=X,format=yuv420p'}],
                                 1080, 1920, '30')
        self.assertIn('[0:v]format=yuv420p,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,'
                      'setsar=1,fps=30', filtro)
        # A cor (HDR de celular para SDR) vem antes de tudo, direto da entrada.
        self.assertIn('[1:v]zscale=X,format=yuv420p,scale=', filtro)
        self.assertIn('[2:a]aresample=48000', filtro)
        self.assertTrue(filtro.endswith('[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]'))

    def test_outra_orientacao_entra_inteira_com_fundo_desfocado(self):
        filtro = montagem.filtro([{'video': 0, 'audio': 0, 'inteiro': True}], 1080, 1920, '30')
        self.assertIn('[0:v]format=yuv420p,split=2[f0][c0]', filtro)
        self.assertIn('[f0]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=10:2', filtro)
        self.assertIn('[c0]scale=1080:1920:force_original_aspect_ratio=decrease', filtro)
        self.assertIn('[fd0][fr0]overlay=(W-w)/2:(H-h)/2,setsar=1,fps=30', filtro)
        # Em pé com deitado é outra orientação; 16:9 com 16:10 não (só perde uma tira das bordas).
        self.assertTrue(montagem.outra_orientacao((1920, 1080), 1080, 1920))
        self.assertFalse(montagem.outra_orientacao((1920, 1200), 1920, 1080))
        self.assertFalse(montagem.outra_orientacao((0, 0), 1080, 1920))

    def test_tamanho_ate_1920_no_lado_maior(self):
        self.assertEqual(montagem.tamanho(3840, 2160), (1920, 1080))
        self.assertEqual(montagem.tamanho(2160, 3840), (1080, 1920))
        self.assertEqual(montagem.tamanho(1080, 1920), (1080, 1920))
        self.assertEqual(montagem.tamanho(641, 361), (640, 360))


class PedidoTests(TestCase):
    def setUp(self):
        from api import routes
        app = FastAPI()
        app.include_router(routes.router)
        self.client, self.routes = TestClient(app), routes
        idioma = patch('core.interface.idioma', return_value='pt-BR')
        idioma.start()
        self.addCleanup(idioma.stop)

    def pedir(self, **corpo):
        with patch.object(self.routes, 'executar_pipeline_background') as executar, \
                patch.object(self.routes, 'reservar_execucao', return_value=object()), \
                patch.object(self.routes, 'finalizar_execucao'):
            resposta = self.client.post('/iniciar-pipeline', json={'entrada': 'C:/videos/a.mp4', 'modo_curadoria': 'manual', **corpo})
        return resposta, executar

    def test_juntar_leva_as_fontes_e_a_ordem(self):
        trechos = [{'inicio': 10, 'fim': 13}, {'inicio': 2, 'fim': 6, 'fonte': 'C:/videos/b.mp4'}]
        resposta, executar = self.pedir(trechos=trechos, juntar=True)
        self.assertEqual(resposta.status_code, 200, resposta.text)
        self.assertEqual(executar.call_args.kwargs['trechos'],
                         [{'inicio': 10.0, 'fim': 13.0}, {'inicio': 2.0, 'fim': 6.0, 'fonte': 'C:/videos/b.mp4'}])
        self.assertTrue(executar.call_args.kwargs['juntar'])
        _, executar = self.pedir(trechos=trechos[:1])
        self.assertFalse(executar.call_args.kwargs['juntar'])

    def test_recusas_voltam_antes_de_comecar(self):
        casos = [
            (dict(trechos=[{'inicio': 2, 'fim': 6, 'fonte': 'C:/videos/b.mp4'}]), 'montagem.fonte_sem_juntar'),
            (dict(juntar=True, trechos=[{'inicio': 0, 'fim': 100}, {'inicio': 200, 'fim': 290}]), 'montagem.longa_demais'),
            (dict(juntar=True, trechos=[{'inicio': 0, 'fim': 3, 'fonte': f'C:/{n}.mp4'} for n in range(6)]), 'montagem.videos_demais'),
        ]
        for corpo, chave in casos:
            with self.subTest(chave=chave):
                resposta, executar = self.pedir(**corpo)
                self.assertEqual(resposta.status_code, 422)
                self.assertIn(tr(chave, maximo=5 if chave == 'montagem.videos_demais' else 3), resposta.json()['detail'][0]['msg'])
                executar.assert_not_called()


@skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'), 'FFmpeg/ffprobe ausentes')
class MontagemRealTests(TestCase):
    def test_dois_videos_diferentes_viram_um_so(self):
        with tempfile.TemporaryDirectory() as pasta:
            pasta = Path(pasta)
            deitado, mudo, em_pe = pasta/'deitado.mp4', pasta/'mudo.mp4', pasta/'celular.mp4'
            # Vídeo deitado com som, 30 fps; e um de celular em pé (girado), mudo e a 25 fps.
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=10',
                            '-f', 'lavfi', '-i', 'sine=frequency=440:duration=10', '-c:v', 'libx264', '-preset', 'ultrafast',
                            '-c:a', 'aac', '-shortest', str(deitado)], check=True, capture_output=True, timeout=60)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=25:d=10',
                            '-c:v', 'libx264', '-preset', 'ultrafast', str(mudo)], check=True, capture_output=True, timeout=60)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-display_rotation', '90', '-i', str(mudo), '-c', 'copy', str(em_pe)],
                           check=True, capture_output=True, timeout=60)
            trechos = [{'inicio': 1, 'fim': 4}, {'inicio': 2, 'fim': 5, 'fonte': str(em_pe)}, {'inicio': 6, 'fim': 8}]
            destino = pasta/'montagem.mp4'
            feita = montagem.montar(trechos, str(deitado), destino, executar_comando)
            self.assertEqual(feita, {'duracao': 8.0, 'emendas': [3.0, 6.0], 'largura': 640, 'altura': 360})
            probe = json.loads(subprocess.run(
                ['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,avg_frame_rate:format=duration',
                 '-of', 'json', str(destino)], check=True, capture_output=True, text=True, timeout=20).stdout)
            fluxos = {s['codec_type']: s for s in probe['streams']}
            self.assertEqual(set(fluxos), {'video', 'audio'})
            self.assertEqual((fluxos['video']['width'], fluxos['video']['height'], fluxos['video']['avg_frame_rate']),
                             (640, 360, '30/1'))
            self.assertAlmostEqual(float(probe['format']['duration']), 8.0, delta=.15)
            # O pedaço do celular em pé (outra orientação) entra inteiro, com o fundo desfocado: sem faixas pretas.
            quadro = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '4.5', '-i', str(destino), '-frames:v', '1',
                                     '-vf', 'crop=20:360:0:0,scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'],
                                    check=True, capture_output=True, timeout=20).stdout
            self.assertGreater(quadro[0], 20)
