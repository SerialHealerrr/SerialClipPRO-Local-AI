"""Vídeo de celular gravado em pé: o arquivo vem deitado com uma marca de rotação, e a medida usa a orientação
em que os quadros chegam ao FFmpeg (já girados)."""
import shutil
import subprocess
import tempfile
from pathlib import Path
from unittest import TestCase, skipUnless
from unittest.mock import patch

from core.pipeline import dimensoes_exibidas, obter_dimensoes_video


class DimensoesExibidasTests(TestCase):
    def test_marca_de_rotacao_troca_largura_e_altura(self):
        deitado = {'width': 1920, 'height': 1080}
        casos = [
            ({}, (1920, 1080)),
            ({'side_data_list': [{'rotation': 90}]}, (1080, 1920)),
            ({'side_data_list': [{'rotation': -90}]}, (1080, 1920)),
            ({'side_data_list': [{'rotation': 270}]}, (1080, 1920)),
            ({'side_data_list': [{'rotation': 180}]}, (1920, 1080)),
            # Marca antiga (tag "rotate"), de arquivos gravados por celulares mais velhos.
            ({'tags': {'rotate': '90'}}, (1080, 1920)),
            ({'tags': {'rotate': 'estranho'}}, (1920, 1080)),
            # Outros dados laterais antes da rotação não atrapalham.
            ({'side_data_list': [{'side_data_type': 'Spherical'}, {'rotation': -90.0}]}, (1080, 1920)),
        ]
        for extra, esperado in casos:
            with self.subTest(extra=extra):
                self.assertEqual(dimensoes_exibidas({**deitado, **extra}), esperado)

    def test_sem_tamanho_vira_zero(self):
        self.assertEqual(dimensoes_exibidas({}), (0, 0))


@skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'), 'FFmpeg/ffprobe ausentes')
class RotacaoRealTests(TestCase):
    def _celular_em_pe(self, pasta):
        deitado, em_pe = Path(pasta)/'deitado.mp4', Path(pasta)/'em_pe.mp4'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=10:d=2',
                        '-c:v', 'libx264', '-preset', 'ultrafast', str(deitado)], check=True, capture_output=True, timeout=60)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-display_rotation', '90', '-i', str(deitado), '-c', 'copy', str(em_pe)],
                       check=True, capture_output=True, timeout=60)
        return deitado, em_pe

    def test_medida_bate_com_os_quadros_decodificados(self):
        with tempfile.TemporaryDirectory() as pasta:
            deitado, em_pe = self._celular_em_pe(pasta)
            self.assertEqual(obter_dimensoes_video(str(deitado)), (640, 360))
            self.assertEqual(obter_dimensoes_video(str(em_pe)), (360, 640))
            quadro = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(em_pe), '-frames:v', '1', '-f', 'rawvideo',
                                     '-pix_fmt', 'gray', '-'], capture_output=True, check=True, timeout=30).stdout
            self.assertEqual(len(quadro), 360 * 640)

    def test_analise_do_estudio_usa_a_orientacao_girada(self):
        from api import routes
        with tempfile.TemporaryDirectory() as pasta:
            _deitado, em_pe = self._celular_em_pe(pasta)
            registro = {'lock': __import__('threading').Lock(), 'resultado': None}
            with patch('core.planos.trocas', return_value=[]), patch('core.planos.amostrar', return_value=[]) as amostrar:
                resultado = routes._analise_da_midia(registro, em_pe)
            self.assertEqual((resultado['largura'], resultado['altura']), (360, 640))
            self.assertEqual(amostrar.call_args.args[3:5], (360, 640))
