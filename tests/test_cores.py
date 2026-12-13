"""Cor do vídeo do computador: celular em 10 bits e HDR vira SDR de 8 bits na entrada (core/cores.py)."""
import json
import shutil
import subprocess
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest import TestCase, mock, skipUnless

from core import cores


class FiltroTests(TestCase):
    def test_sdr_so_garante_os_8_bits(self):
        self.assertEqual(cores.filtro_sdr(None), 'format=yuv420p')

    def test_hdr_com_zscale_faz_tonemap(self):
        with mock.patch.object(cores, 'tem_zscale', return_value=True):
            filtro = cores.filtro_sdr('arib-std-b67')
        self.assertTrue(filtro.startswith('zscale=tin=arib-std-b67:pin=bt2020:min=bt2020nc:rin=tv:t=linear'))
        self.assertIn('tonemap=tonemap=hable', filtro)
        self.assertTrue(filtro.endswith('zscale=t=bt709:m=bt709:r=tv,format=yuv420p'))

    def test_hdr_sem_zscale_troca_so_as_cores(self):
        with mock.patch.object(cores, 'tem_zscale', return_value=False), mock.patch.object(cores.registro, 'aviso'):
            self.assertEqual(cores.filtro_sdr('smpte2084'),
                             'colorspace=all=bt709:iall=bt2020:itrc=bt2020-10:fast=1,format=yuv420p')

    def test_perfil_le_a_transferencia_e_ignora_o_resto(self):
        def sonda(transferencia):
            return lambda _: SimpleNamespace(stdout=json.dumps({'streams': [{'color_transfer': transferencia}]}))
        self.assertEqual(cores.perfil('v.mp4', sonda('arib-std-b67')), 'arib-std-b67')
        self.assertEqual(cores.perfil('v.mp4', sonda('smpte2084')), 'smpte2084')
        self.assertIsNone(cores.perfil('v.mp4', sonda('bt709')))
        self.assertIsNone(cores.perfil('v.mp4', lambda _: SimpleNamespace(stdout='não é json')))
        self.assertIsNone(cores.perfil('v.mp4', lambda _: SimpleNamespace(stdout='')))

        def falha(_):
            raise OSError('ffprobe ausente')
        self.assertIsNone(cores.perfil('v.mp4', falha))


@skipUnless(shutil.which('ffmpeg') and shutil.which('ffprobe'), 'FFmpeg/ffprobe ausentes')
class CelularHdrRealTests(TestCase):
    """Um vídeo como o do iPhone (HEVC, 10 bits, HLG) sai em H.264 de 8 bits, que player e placas aceitam."""

    def setUp(self):
        self.pasta = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.pasta, True)
        self.video = self.pasta/'iphone.mov'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=720x1280:r=30:d=2',
                        '-pix_fmt', 'yuv420p10le', '-c:v', 'libx265',
                        '-x265-params', 'log-level=error:colorprim=bt2020:transfer=arib-std-b67:colormatrix=bt2020nc',
                        '-color_primaries', 'bt2020', '-color_trc', 'arib-std-b67', '-colorspace', 'bt2020nc',
                        str(self.video)], check=True, capture_output=True, timeout=120)

    def converter(self, filtro):
        saida = self.pasta/'saida.mp4'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(self.video), '-vf', filtro, '-c:v', 'libx264',
                        '-preset', 'ultrafast', str(saida)], check=True, capture_output=True, timeout=120)
        return json.loads(subprocess.run(
            ['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=pix_fmt,profile,color_transfer',
             '-of', 'json', str(saida)], check=True, capture_output=True, text=True, timeout=20).stdout)['streams'][0]

    def test_mede_o_hdr_e_converte_com_o_ffmpeg_instalado(self):
        self.assertEqual(cores.perfil(self.video), 'arib-std-b67')
        fluxo = self.converter(cores.filtro_do_arquivo(self.video))
        self.assertEqual(fluxo['pix_fmt'], 'yuv420p')
        self.assertNotEqual(fluxo['profile'], 'High 10')
        if cores.tem_zscale():
            self.assertEqual(fluxo.get('color_transfer'), 'bt709')

    def test_caminho_sem_zscale_tambem_roda(self):
        with mock.patch.object(cores, 'tem_zscale', return_value=False), mock.patch.object(cores.registro, 'aviso'):
            filtro = cores.filtro_sdr('arib-std-b67')
        self.assertEqual(self.converter(filtro)['pix_fmt'], 'yuv420p')
