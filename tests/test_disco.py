"""Espaço em disco: aviso claro antes de começar e quando o disco enche no meio da execução."""
import contextlib
import errno
import io
import tempfile
import unittest
from collections import namedtuple
from contextlib import ExitStack
from pathlib import Path
from unittest.mock import patch

from core import disco, pipeline, review
from core.config import estado_pipeline
from core.erros import ErroEsperado, ErroFFmpeg

Uso = namedtuple('Uso', 'total used free')
GB = 1024 ** 3


class DiscoTests(unittest.TestCase):
    def setUp(self):
        idioma = patch('core.interface.idioma', return_value='pt-BR')
        idioma.start()
        self.addCleanup(idioma.stop)

    def test_pouco_espaco_tem_frase_clara_com_os_numeros(self):
        with patch('core.disco.shutil.disk_usage', return_value=Uso(100 * GB, 99 * GB, int(1.4 * GB))):
            with self.assertRaises(ErroEsperado) as erro:
                disco.conferir_espaco('C:/dados')
        self.assertEqual(erro.exception.categoria, 'arquivos')
        self.assertIn('1,4 GB', str(erro.exception))
        self.assertIn('2,0 GB', str(erro.exception))
        self.assertIn('Limpar cache', str(erro.exception))

    def test_espaco_suficiente_ou_impossivel_de_medir_segue(self):
        with patch('core.disco.shutil.disk_usage', return_value=Uso(100 * GB, 50 * GB, 50 * GB)):
            disco.conferir_espaco('C:/dados')
        with patch('core.disco.shutil.disk_usage', side_effect=OSError('pasta de rede')):
            disco.conferir_espaco('C:/dados')

    def test_indicador_da_barra_lateral(self):
        with patch('core.disco.shutil.disk_usage', return_value=Uso(500 * GB, 380 * GB, 120 * GB)):
            medida = disco.espaco(r'C:\\Dados\\ClipPRO')
        self.assertEqual(medida['livre'], 120 * GB)
        self.assertEqual(medida['total'], 500 * GB)
        self.assertEqual((medida['minimo'], medida['atencao']), (disco.ESPACO_MINIMO, disco.ESPACO_ATENCAO))
        with patch('core.disco.shutil.disk_usage', side_effect=OSError('rede')):
            self.assertIsNone(disco.espaco('Z:/'))

    def test_limpar_cache_traz_o_espaco_livre_junto(self):
        from api.review import cache
        with patch('core.disco.shutil.disk_usage', return_value=Uso(500 * GB, 380 * GB, 120 * GB)):
            self.assertEqual(cache(None)['disco']['livre'], 120 * GB)

    def test_numeros_em_ingles_usam_ponto(self):
        with patch('core.interface.idioma', return_value='en'):
            self.assertEqual(disco.gigabytes(int(1.5 * GB)), '1.5')

    def test_reconhece_disco_cheio_de_cada_origem(self):
        cheio_windows = OSError(None, 'There is not enough space on the disk')
        cheio_windows.winerror = 112
        casos = (
            OSError(errno.ENOSPC, 'No space left on device'),
            cheio_windows,
            ErroFFmpeg('[Render] Corte 3', 'av_interleaved_write_frame(): No space left on device'),
            # yt-dlp embrulha o erro do disco no DownloadError dele.
            RuntimeError('ERROR: unable to write data: [Errno 28] No space left on device'),
        )
        for erro in casos:
            with self.subTest(erro=erro):
                self.assertTrue(disco.eh_disco_cheio(erro))
        try:
            try:
                raise OSError(errno.ENOSPC, 'No space left on device')
            except OSError as causa:
                raise RuntimeError('falha ao salvar o relatório') from causa
        except RuntimeError as encadeado:
            self.assertTrue(disco.eh_disco_cheio(encadeado))
        for erro in (OSError(errno.EACCES, 'Permission denied'), ValueError('outro'), None):
            with self.subTest(erro=erro):
                self.assertFalse(disco.eh_disco_cheio(erro))


class PipelineDiscoTests(unittest.TestCase):
    def setUp(self):
        idioma = patch('core.interface.idioma', return_value='pt-BR')
        idioma.start()
        self.addCleanup(idioma.stop)

    def rodar(self, **cortes):
        with ExitStack() as stack, tempfile.TemporaryDirectory() as pasta:
            raiz = Path(pasta)
            (raiz / 'finais').mkdir()
            origem = raiz / 'video.mp4'
            origem.write_bytes(b'x')
            for nome, valor in (('PASTA_TEMP', str(raiz)), ('PASTA_DESTINO', str(raiz / 'finais')),
                                ('REPORT_DIR', raiz / 'relatorios')):
                stack.enter_context(patch.object(pipeline, nome, valor))
            stack.enter_context(patch.object(review, 'ROOT', raiz / 'cache_revisao'))
            self.ollama = stack.enter_context(patch.object(pipeline, 'verificar_ollama'))
            stack.enter_context(patch.object(pipeline, 'tem_audio', return_value=True))
            stack.enter_context(patch.object(pipeline, 'obter_dimensoes_video', return_value=(1920, 1080)))
            stack.enter_context(patch.object(pipeline, 'carregar_config_estudio', return_value={}))
            stack.enter_context(patch.object(pipeline, 'preparar_cortes_contextuais', **cortes))
            stack.enter_context(contextlib.redirect_stdout(io.StringIO()))
            pipeline.executar_pipeline_background(str(origem), 3)

    def test_sem_espaco_para_antes_de_baixar_ou_transcrever(self):
        with patch('core.disco.shutil.disk_usage', return_value=Uso(100 * GB, 99 * GB, GB)):
            self.rodar(return_value=[])
        self.assertEqual(estado_pipeline['etapa'], -1)
        self.assertIn('Pouco espaço livre', estado_pipeline['status'])
        self.ollama.assert_not_called()

    def test_disco_cheio_no_meio_vira_a_frase_clara(self):
        self.rodar(side_effect=OSError(errno.ENOSPC, 'No space left on device'))
        self.assertEqual(estado_pipeline['etapa'], -1)
        self.assertIn('encheu durante a execução', estado_pipeline['status'])
        self.assertNotIn('Errno', estado_pipeline['status'])


if __name__ == '__main__':
    unittest.main()
