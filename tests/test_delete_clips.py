import os
import tempfile
import unittest
from unittest.mock import patch
from api.routes import deletar_selecionados
from api.models import ExportRequest


class DeleteTests(unittest.TestCase):
    def test_50_bloqueados_tem_apenas_quatro_esperas(self):
        with patch('api.routes.os.unlink', side_effect=PermissionError), patch('api.routes.time.sleep') as sleep:
            result = deletar_selecionados(ExportRequest(videos=[f'/videos/{i}.mp4' for i in range(50)]))
        self.assertEqual(len(result['falhas']), 50)
        self.assertEqual(sleep.call_count, 4)
        self.assertEqual(result['arquivos'], [])

    def test_video_excluido_conta_mesmo_com_metadata_bloqueado(self):
        with patch('api.routes.os.unlink', side_effect=[None, PermissionError, None]):
            result = deletar_selecionados(ExportRequest(videos=['/videos/a.mp4']))
        self.assertEqual(result['arquivos'], ['a.mp4'])
        self.assertEqual(len(result['avisos']), 1)

    def test_exclusao_real_e_ausente_sem_tocar_exportados(self):
        with tempfile.TemporaryDirectory() as folder:
            ready = os.path.join(folder, 'ready')
            os.mkdir(ready)
            exported = os.path.join(folder, 'a.mp4')
            for path in (exported, os.path.join(ready, 'a.mp4'), os.path.join(ready, 'a.mp4.json')):
                with open(path, 'w') as file:
                    file.write('test')
            with patch('api.routes.PASTA_DESTINO', ready):
                result = deletar_selecionados(ExportRequest(videos=['/videos/a.mp4', '/videos/missing.mp4']))
            self.assertEqual(result['arquivos'], ['a.mp4'])
            self.assertEqual(result['ausentes'], ['missing.mp4'])
            self.assertEqual(os.listdir(ready), [])
            self.assertTrue(os.path.exists(exported))
