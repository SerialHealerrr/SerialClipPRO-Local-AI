import os
import tempfile
import unittest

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


if __name__ == '__main__':
    unittest.main()
