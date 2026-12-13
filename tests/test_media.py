import asyncio
import os
import tempfile
import unittest
from pathlib import Path
from fastapi import FastAPI
from fastapi.testclient import TestClient
from api.media import InterfaceFiles, MediaFiles, MediaResponse


class MediaTests(unittest.TestCase):
    def test_interface_confere_antes_de_reusar_menos_os_assets_com_hash(self):
        with tempfile.TemporaryDirectory() as folder:
            Path(folder, 'index.html').write_text('<p>app</p>')
            Path(folder, 'guia').mkdir()
            Path(folder, 'guia', 'revisao.en.png').write_bytes(b'png')
            Path(folder, 'assets').mkdir()
            Path(folder, 'assets', 'index-abc123.js').write_text('js')
            app = FastAPI()
            app.mount('/', InterfaceFiles(directory=folder, html=True))
            client = TestClient(app)
            imagem = client.get('/guia/revisao.en.png')
            self.assertEqual(imagem.headers['cache-control'], 'no-cache')
            self.assertEqual(client.get('/').headers['cache-control'], 'no-cache')
            # Ao conferir, a imagem que não mudou volta como 304, ainda com o mesmo aviso.
            igual = client.get('/guia/revisao.en.png', headers={'If-None-Match': imagem.headers['etag']})
            self.assertEqual(igual.status_code, 304)
            self.assertEqual(igual.headers['cache-control'], 'no-cache')
            self.assertIn('immutable', client.get('/assets/index-abc123.js').headers['cache-control'])

    def test_ranges_head_and_paths(self):
        with tempfile.TemporaryDirectory() as folder:
            Path(folder, 'clip.mp4').write_bytes(b'0123456789')
            app = FastAPI()
            app.mount('/videos', MediaFiles(directory=folder))
            client = TestClient(app)
            self.assertEqual(client.get('/videos/clip.mp4').content, b'0123456789')
            response = client.get('/videos/clip.mp4', headers={'Range': 'bytes=2-5'})
            self.assertEqual(response.status_code, 206)
            self.assertEqual(response.content, b'2345')
            self.assertEqual(response.headers['content-range'], 'bytes 2-5/10')
            multi = client.get('/videos/clip.mp4', headers={'Range': 'bytes=0-1,8-9'})
            self.assertEqual(len(multi.content), int(multi.headers['content-length']))
            self.assertIn(b'01', multi.content)
            self.assertIn(b'89', multi.content)
            self.assertEqual(client.head('/videos/clip.mp4').content, b'')
            self.assertEqual(client.get('/videos/clip.mp4', headers={'Range': 'bytes=99-'}).status_code, 416)
            self.assertEqual(client.get('/videos/%2e%2e/outside.mp4').status_code, 404)

    def test_delete_during_active_http_send(self):
        # On Windows unlink fails if the response still owns an open read handle.
        for range_header in (None, b'bytes=0-9', b'bytes=0-1,8-9'):
            with self.subTest(range=range_header), tempfile.TemporaryDirectory() as folder:
                path = Path(folder, 'clip.mp4')
                path.write_bytes(b'0123456789')
                response = MediaResponse(path, stat_result=path.stat())
                deleted = []

                async def send(message):
                    if message['type'] == 'http.response.body' and message.get('body') in (b'0123456789', b'01'):
                        os.unlink(path)
                        deleted.append(True)
                        raise asyncio.CancelledError()

                async def run():
                    try:
                        await response({'type': 'http', 'method': 'GET', 'headers':
                            [(b'range', range_header)] if range_header else []}, None, send)
                    except asyncio.CancelledError:
                        pass

                asyncio.run(run())
                self.assertEqual(deleted, [True])
