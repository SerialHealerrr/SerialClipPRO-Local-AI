import json
import os
import shutil
import subprocess
import tempfile
import time
import unittest
from unittest import mock

from fastapi import FastAPI
from fastapi.testclient import TestClient

from api import video_local
from api.origem import SoDaInterface


class VideoLocalTests(unittest.TestCase):
    """Player do Eu marco os trechos: o vídeo do computador só é lido por uma chave que a interface pediu."""

    def setUp(self):
        app = FastAPI()
        app.add_middleware(SoDaInterface)
        app.include_router(video_local.router, prefix='/api')
        self.client = TestClient(app)
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        self.video = os.path.join(self.pasta.name, 'live.mp4')
        with open(self.video, 'wb') as arquivo:
            arquivo.write(bytes(range(256)) * 40)
        video_local._chaves.clear()

    def registrar(self, caminho, **extra):
        return self.client.post('/api/video-local', json={'caminho': caminho}, **extra)

    def test_registra_e_serve_em_pedacos(self):
        resposta = self.registrar(self.video)
        self.assertEqual(resposta.status_code, 200)
        url = resposta.json()['url']
        self.assertRegex(url, r'^/api/video-local/[0-9a-f]{32}$')
        inteiro = self.client.get(url)
        self.assertEqual(inteiro.status_code, 200)
        self.assertEqual(inteiro.headers['content-type'], 'video/mp4')
        self.assertEqual(len(inteiro.content), 256 * 40)
        # O player pula no tempo pedindo um pedaço do arquivo.
        pedaco = self.client.get(url, headers={'Range': 'bytes=10-19'})
        self.assertEqual(pedaco.status_code, 206)
        self.assertEqual(pedaco.content, bytes(range(10, 20)))

    def test_o_mesmo_video_reaproveita_a_chave(self):
        self.assertEqual(self.registrar(self.video).json(), self.registrar(self.video).json())

    def test_chave_desconhecida_nao_le_nada(self):
        self.registrar(self.video)
        self.assertEqual(self.client.get('/api/video-local/' + '0' * 32).status_code, 404)

    def test_recusa_o_que_nao_e_video_ou_nao_existe(self):
        texto = os.path.join(self.pasta.name, 'senhas.txt')
        with open(texto, 'w') as arquivo:
            arquivo.write('x')
        self.assertEqual(self.registrar(texto).status_code, 400)
        self.assertEqual(self.registrar(os.path.join(self.pasta.name, 'sumiu.mp4')).status_code, 404)

    def test_outro_site_nao_consegue_pedir_a_chave(self):
        resposta = self.registrar(self.video, headers={'Origin': 'https://site-qualquer.example'})
        self.assertEqual(resposta.status_code, 403)
        self.assertEqual(video_local._chaves, {})

    def test_video_apagado_depois_deixa_de_ser_servido(self):
        url = self.registrar(self.video).json()['url']
        os.remove(self.video)
        self.assertEqual(self.client.get(url).status_code, 404)

    def test_guarda_so_as_chaves_mais_recentes(self):
        urls = []
        for i in range(video_local.MAXIMO_CHAVES + 1):
            caminho = os.path.join(self.pasta.name, f'v{i}.mp4')
            with open(caminho, 'wb') as arquivo:
                arquivo.write(b'0')
            urls.append(self.registrar(caminho).json()['url'])
        self.assertEqual(self.client.get(urls[0]).status_code, 404)
        self.assertEqual(self.client.get(urls[-1]).status_code, 200)


@unittest.skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'), 'FFmpeg/ffprobe ausentes')
class CopiaDoPlayerTests(unittest.TestCase):
    """Celular em HEVC 10 bits com HDR (HLG): o player não abre, e a cópia leve sai em H.264 de 8 bits."""

    def setUp(self):
        app = FastAPI()
        app.add_middleware(SoDaInterface)
        app.include_router(video_local.router, prefix='/api')
        self.client = TestClient(app)
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        video_local._chaves.clear()
        video_local._copias.clear()
        self.video = os.path.join(self.pasta.name, 'celular.mp4')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=3',
                        '-f', 'lavfi', '-i', 'sine=frequency=440:duration=3', '-pix_fmt', 'yuv420p10le',
                        '-c:v', 'libx265', '-x265-params', 'log-level=error:colorprim=bt2020:transfer=arib-std-b67:colormatrix=bt2020nc',
                        '-color_primaries', 'bt2020', '-color_trc', 'arib-std-b67', '-colorspace', 'bt2020nc',
                        '-c:a', 'aac', '-shortest', self.video], check=True, capture_output=True, timeout=120)

    def test_prepara_a_copia_e_serve_pela_chave_nova(self):
        chave = self.client.post('/api/video-local', json={'caminho': self.video}).json()['url'].split('/')[-1]
        with mock.patch('core.config.PASTA_TEMP', self.pasta.name):
            inicio = self.client.post(f'/api/video-local/{chave}/copia')
            self.assertEqual(inicio.status_code, 200)
            situacao = inicio.json()
            limite = time.monotonic() + 120
            while situacao['estado'] == 'gerando' and time.monotonic() < limite:
                time.sleep(.3)
                situacao = self.client.get(f'/api/video-local/{chave}/copia').json()
            self.assertEqual(situacao['estado'], 'pronta', situacao)
            self.assertEqual(situacao['progresso'], 100)
            copia = video_local._chaves[situacao['url'].split('/')[-1]]
            # Pedir de novo reaproveita a cópia pronta, sem gerar outra.
            self.assertEqual(self.client.post(f'/api/video-local/{chave}/copia').json()['estado'], 'pronta')
        fluxo = json.loads(subprocess.run(
            ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,pix_fmt,width,height',
             '-of', 'json', copia], check=True, capture_output=True, text=True, timeout=20).stdout)['streams'][0]
        self.assertEqual((fluxo['codec_name'], fluxo['pix_fmt'], fluxo['width'], fluxo['height']), ('h264', 'yuv420p', 540, 960))
        self.assertEqual(self.client.get(situacao['url']).status_code, 200)

    def test_outro_site_nao_pede_a_copia(self):
        chave = self.client.post('/api/video-local', json={'caminho': self.video}).json()['url'].split('/')[-1]
        resposta = self.client.post(f'/api/video-local/{chave}/copia', headers={'Origin': 'https://site-qualquer.example'})
        self.assertEqual(resposta.status_code, 403)
        self.assertEqual(video_local._copias, {})


if __name__ == '__main__':
    unittest.main()
