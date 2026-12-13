import contextlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from unittest.mock import patch
from concurrent.futures import ThreadPoolExecutor

from fastapi import BackgroundTasks, HTTPException
from pydantic import ValidationError

from api.models import PipelineRequest, CropBox
from api.routes import iniciar_pipeline, obter_status, stop_pipeline
from core import audio, encoders, execution, pipeline, review
from core.config import estado_pipeline
from core.execution import (
    Execucao, PipelineCancelado, executar_comando, reservar_execucao,
    finalizar_execucao, solicitar_cancelamento,
)


class ControleTests(unittest.TestCase):
    def test_reserva_atomica_e_cancelamento_bloqueiam_novo_inicio(self):
        with ThreadPoolExecutor(max_workers=8) as pool:
            resultados = list(pool.map(lambda _: reservar_execucao(), range(8)))
        vencedores = [item for item in resultados if item is not None]
        self.assertEqual(len(vencedores), 1)
        execucao = vencedores[0]
        try:
            stop_pipeline()
            self.assertTrue(obter_status()['executando'])
            self.assertTrue(obter_status()['cancelando'])
            with self.assertRaises(HTTPException) as erro:
                iniciar_pipeline(PipelineRequest(entrada='video.mp4'), BackgroundTasks())
            self.assertEqual(erro.exception.status_code, 409)
        finally:
            finalizar_execucao(execucao)
        self.assertFalse(obter_status()['executando'])
        self.assertIn('cancelado', obter_status()['status'])
        nova = reservar_execucao()
        self.assertIsNotNone(nova)
        finalizar_execucao(nova)

    def test_cancelamento_encerra_subprocesso_real(self):
        execucao = Execucao()
        timer = threading.Timer(0.3, execucao.cancelamento.set)
        timer.start()
        inicio = time.monotonic()
        try:
            with self.assertRaises(PipelineCancelado):
                executar_comando([sys.executable, '-c', 'import time; time.sleep(30)'], execucao,
                                 stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        finally:
            timer.join()
        self.assertLess(time.monotonic() - inicio, 5)

    def test_rejeita_entradas_invalidas(self):
        for limite in (0, -1, 51):
            with self.assertRaises(ValidationError):
                PipelineRequest(entrada='video.mp4', max_cortes=limite)
        with self.assertRaises(ValidationError):
            PipelineRequest(entrada='   ')
        with self.assertRaises(ValidationError):
            CropBox(w=30, h=30, x=90, y=0)
        with self.assertRaises(ValidationError):
            CropBox(w=float('nan'), h=30, x=0, y=0)


class AudioTests(unittest.TestCase):
    def analisar(self, tempos, ignorar=600):
        log = '\n'.join(f'frame:0 pts_time:{t}\nlavfi.astats.Overall.RMS_level=-20' for t in tempos)
        with patch.object(execution, 'executar_comando', return_value=subprocess.CompletedProcess([], 0, '', log)):
            return audio.detectar_segmentos_narrativos('fonte', ignorar_inicio_segundos=ignorar)

    def test_video_curto_nao_e_descartado(self):
        self.assertEqual(self.analisar([10, 100]), [10, 100])

    def test_live_preserva_regra_de_abertura(self):
        self.assertEqual(self.analisar([10, 650, 750]), [650, 750])
        self.assertEqual(self.analisar([10, 650, 750], 0), [10, 650, 750])

    def test_erro_ffmpeg_nao_vira_lista_vazia(self):
        with patch.object(execution, 'executar_comando', return_value=subprocess.CompletedProcess([], 1, '', 'erro')):
            with self.assertRaises(RuntimeError):
                audio.detectar_segmentos_narrativos('fonte')

    def test_audio_analise_usa_filter_levemente_mais_eficiente(self):
        with patch.object(execution, 'executar_comando', return_value=subprocess.CompletedProcess([], 0, '', 'frame:0 pts_time:10.0\n')) as mock_exec:
            audio.detectar_segmentos_narrativos('fonte', ignorar_inicio_segundos=0)
        cmd = mock_exec.call_args.args[0]
        self.assertIn('astats=metadata=1:reset=1', cmd[cmd.index('-af') + 1])
        self.assertIn('ametadata=print', cmd[cmd.index('-af') + 1])
        self.assertIn('-vn', cmd)
        self.assertEqual(cmd[cmd.index('-map') + 1], '0:a:0')


MEDICAO_LOUDNORM = '''[Parsed_loudnorm_0 @ 0000]
{
	"input_i" : "-21.90",
	"input_tp" : "-6.31",
	"input_lra" : "4.20",
	"input_thresh" : "-32.10",
	"output_i" : "-14.05",
	"output_tp" : "-1.50",
	"output_lra" : "3.90",
	"output_thresh" : "-24.20",
	"normalization_type" : "dynamic",
	"target_offset" : "0.05"
}
'''


class PipelineTests(unittest.TestCase):
    def setUp(self):
        encoders.redefinir()
        self.addCleanup(encoders.redefinir)

    def simular(self, cpu_falha=False, cancelar=False, youtube=False, amd_disponivel=False, intel_disponivel=False, cortes=1,
                medicao=MEDICAO_LOUDNORM, modo='picos', trechos=None, juntar=False):
        """Executa o pipeline com a curadoria simulada; FFmpeg e renderização passam por executar()."""
        with tempfile.TemporaryDirectory() as pasta, contextlib.ExitStack() as stack:
            root = Path(pasta)
            cache, destino = root / 'cache', root / 'videos'
            cache.mkdir()
            destino.mkdir()
            antigo = destino / 'antigo.mp4'
            antigo.write_bytes(b'preservar')
            origem = root / 'local.mp4'
            origem.write_bytes(b'local')
            comandos, chamadas = [], []

            def executar(cmd, **kwargs):
                comandos.append(cmd)
                if cmd[-1] == '-':  # medição do loudnorm: só imprime o JSON
                    return subprocess.CompletedProcess(cmd, 0, '', medicao)
                output = Path(cmd[-1])
                if 'h264_nvenc' in cmd:
                    return subprocess.CompletedProcess(cmd, 1, '', 'NVENC indisponivel')
                if 'h264_amf' in cmd and not amd_disponivel:
                    return subprocess.CompletedProcess(cmd, 1, '', 'AMF indisponivel')
                if 'h264_qsv' in cmd and not intel_disponivel:
                    return subprocess.CompletedProcess(cmd, 1, '', 'QSV indisponivel')
                if '-filter_complex' in cmd and cpu_falha:
                    output.write_bytes(b'incompleto')
                    return subprocess.CompletedProcess(cmd, 1, '', 'CPU falhou')
                output.write_bytes(b'x' * 11000)
                return subprocess.CompletedProcess(cmd, 0, '', '')

            def curadoria(entrada, fonte_audio, fonte_video, pasta_temp, max_cortes, execucao, *args, **kwargs):
                chamadas.append(dict(entrada=entrada, fonte_audio=fonte_audio, fonte_video=fonte_video,
                                     max_cortes=max_cortes, **kwargs))
                if cancelar:
                    solicitar_cancelamento()
                resultado = []
                for i in range(max_cortes):
                    trecho = Path(pasta_temp) / f'trecho_{i}.mp4'
                    trecho.write_bytes(b'x' * 11000)
                    resultado.append({'inicio': 600.0 + 100 * i, 'duracao': 30.0, 'trecho_path': str(trecho),
                                      'palavras': [{'word': 'teste', 'start': 1.0, 'end': 1.5}]})
                return resultado

            stack.enter_context(patch.object(review, 'ROOT', root / 'cache_revisao'))
            stack.enter_context(patch.object(pipeline, 'PASTA_TEMP', str(cache)))
            self.ollama = stack.enter_context(patch.object(pipeline, 'verificar_ollama'))
            stack.enter_context(patch.object(pipeline, 'PASTA_DESTINO', str(destino)))
            stack.enter_context(patch.object(pipeline, 'REPORT_DIR', root / 'relatorios'))
            stack.enter_context(patch.object(pipeline, 'obter_dimensoes_video', return_value=(1920, 1080)))
            stack.enter_context(patch.object(pipeline, 'preparar_cortes_contextuais', side_effect=curadoria))
            stack.enter_context(patch.object(pipeline, 'carregar_config_estudio', return_value={}))
            stack.enter_context(patch.object(pipeline, 'executar_comando', side_effect=executar))
            stack.enter_context(patch.object(pipeline, 'validar_video'))
            self.tem_audio = stack.enter_context(patch.object(pipeline, 'tem_audio', return_value=True))
            self.preparar_youtube = stack.enter_context(
                patch.object(pipeline, 'preparar_origem_youtube', return_value=('audio.m4a', 'video-only')))
            self.stream_youtube = stack.enter_context(
                patch.object(pipeline, 'obter_stream_youtube', return_value=('audio-stream', 'video-stream')))
            entrada = 'https://youtube.com/watch?v=teste' if youtube else str(origem)
            def montar(trechos, entrada, destino, *args, **kwargs):
                Path(destino).write_bytes(b'montagem')
                return {'duracao': 8.0, 'emendas': [3.0, 6.0], 'largura': 1920, 'altura': 1080}
            self.montar = stack.enter_context(patch('core.montagem.montar', side_effect=montar))
            with contextlib.redirect_stdout(io.StringIO()):
                pipeline.executar_pipeline_background(entrada, cortes, modo_curadoria=modo, trechos=trechos, juntar=juntar)
            self.bases = [json.loads(p.read_text(encoding='utf-8')) for p in (root / 'cache_revisao').glob('*/dados.json')]
            self.assertEqual(antigo.read_bytes(), b'preservar')
            self.assertEqual(list(cache.iterdir()), [])
            self.assertFalse(estado_pipeline['executando'])
            self.chamadas = chamadas
            return dict(estado_pipeline), comandos, [p.name for p in destino.iterdir()]

    def test_fallback_cpu_publica_somente_apos_sucesso(self):
        estado, comandos, arquivos = self.simular()
        self.assertEqual(estado['progresso_pct'], 100)
        self.assertEqual(len(estado['videos']), 1)
        self.assertEqual(len(arquivos), 2)
        self.assertTrue(any('h264_nvenc' in cmd for cmd in comandos))
        finais = [cmd[cmd.index('-c:v')+1] for cmd in comandos if '-filter_complex' in cmd]
        self.assertEqual(finais, ['h264_nvenc', 'h264_amf', 'h264_qsv', 'libx264'])

    def test_encoder_que_falhou_e_pulado_nos_cortes_seguintes(self):
        estado, comandos, arquivos = self.simular(cortes=2)
        self.assertEqual(len(estado['videos']), 2)
        finais = [cmd[cmd.index('-c:v')+1] for cmd in comandos if '-filter_complex' in cmd]
        self.assertEqual(finais, ['h264_nvenc', 'h264_amf', 'h264_qsv', 'libx264', 'libx264'])
        self.assertEqual(estado['encoder'], 'CPU libx264')

    def test_falha_de_todos_os_encoders_nao_marca_hardware(self):
        self.simular(cpu_falha=True)
        nomes = [nome for nome, _ in encoders.codecs_renderizacao()]
        self.assertEqual(nomes, ['NVIDIA NVENC', 'AMD AMF', 'Intel QuickSync', 'CPU libx264'])

    def test_render_normaliza_audio_em_duas_passadas(self):
        _, comandos, _ = self.simular()
        medicoes = [cmd for cmd in comandos if cmd[-1] == '-']
        self.assertEqual(len(medicoes), 1)
        self.assertIn('print_format=json', medicoes[0][medicoes[0].index('-af') + 1])
        final = next(cmd for cmd in comandos if '-filter_complex' in cmd)
        filtro = final[final.index('-af') + 1]
        self.assertTrue(filtro.startswith('loudnorm=I=-14:TP=-1.5:LRA=11'))
        self.assertIn(':measured_I=-21.90:measured_TP=-6.31:measured_LRA=4.20', filtro)
        self.assertIn(':offset=0.05:linear=true', filtro)
        self.assertEqual(final[final.index('-ar') + 1], '48000')

    def test_sem_medicao_valida_usa_uma_passada(self):
        _, comandos, _ = self.simular(medicao='{"input_i" : "-inf", "input_tp" : "-inf", "input_lra" : "0.00", '
                                               '"input_thresh" : "-inf", "target_offset" : "inf"}')
        final = next(cmd for cmd in comandos if '-filter_complex' in cmd)
        self.assertEqual(final[final.index('-af') + 1], 'loudnorm=I=-14:TP=-1.5:LRA=11')

    def test_amd_disponivel_publica_sem_fallback_cpu(self):
        estado, comandos, arquivos = self.simular(amd_disponivel=True)
        self.assertEqual(estado['progresso_pct'], 100)
        self.assertEqual(len(arquivos), 2)
        finais = [cmd[cmd.index('-c:v')+1] for cmd in comandos if '-filter_complex' in cmd]
        self.assertEqual(finais, ['h264_nvenc', 'h264_amf'])

    def test_intel_disponivel_publica_sem_fallback_cpu(self):
        estado, comandos, arquivos = self.simular(intel_disponivel=True)
        self.assertEqual(estado['progresso_pct'], 100)
        self.assertEqual(len(arquivos), 2)
        finais = [cmd[cmd.index('-c:v')+1] for cmd in comandos if '-filter_complex' in cmd]
        self.assertEqual(finais, ['h264_nvenc', 'h264_amf', 'h264_qsv'])

    def test_dupla_falha_nao_publica_arquivo_incompleto(self):
        estado, _, arquivos = self.simular(cpu_falha=True)
        self.assertEqual(estado['etapa'], -1)
        self.assertLess(estado['progresso_pct'], 100)
        self.assertEqual(estado['videos'], [])
        self.assertEqual(arquivos, ['antigo.mp4'])

    def test_cancelamento_nao_chega_a_renderizacao(self):
        estado, comandos, _ = self.simular(cancelar=True)
        self.assertIn('cancelado', estado['status'])
        self.assertFalse(any('-filter_complex' in cmd for cmd in comandos))

    def test_picos_usa_a_curadoria_compartilhada_pelos_melhores_da_vod(self):
        self.simular(cortes=3)
        self.assertEqual(self.chamadas[0]['modo'], 'picos')
        self.assertEqual(self.chamadas[0]['max_cortes'], 3)

    def test_youtube_amostrados_usam_audio_local(self):
        for modo in ('picos', 'hibrido'):
            with self.subTest(modo=modo):
                self.simular(youtube=True, modo=modo)
                self.preparar_youtube.assert_called_once()
                self.stream_youtube.assert_not_called()
                self.assertEqual((self.chamadas[0]['fonte_audio'], self.chamadas[0]['fonte_video']),
                                 ('audio.m4a', 'video-only'))

    def test_modo_manual_nao_consulta_o_ollama_e_aceita_video_sem_audio(self):
        trechos = [{'inicio': 10.0, 'fim': 40.0}]
        estado, _, _ = self.simular(modo='manual', trechos=trechos)
        self.ollama.assert_not_called()
        self.tem_audio.assert_not_called()
        self.assertEqual((self.chamadas[0]['modo'], self.chamadas[0]['trechos']), ('manual', trechos))
        self.assertNotIn('Erro', estado['status'])
        self.simular(modo='picos')
        self.ollama.assert_called_once()

    def test_juntar_monta_antes_e_segue_com_um_trecho_so(self):
        trechos = [{'inicio': 10.0, 'fim': 13.0}, {'inicio': 2.0, 'fim': 5.0, 'fonte': 'C:/outro.mp4'}, {'inicio': 30.0, 'fim': 32.0}]
        estado, _, _ = self.simular(modo='manual', trechos=trechos, juntar=True)
        self.assertNotIn('Erro', estado['status'])
        # A montagem recebe os trechos na ordem da lista; o pipeline segue com ela e um trecho do começo ao fim.
        self.assertEqual(self.montar.call_args.args[0], trechos)
        self.assertTrue(self.chamadas[0]['entrada'].endswith('montagem.mp4'))
        self.assertEqual(self.chamadas[0]['trechos'], [{'inicio': 0.0, 'fim': 8.0}])
        # As emendas ficam na base da Revisão.
        self.assertEqual([b.get('emendas') for b in self.bases], [[3.0, 6.0]])
        # Sem juntar, nada de montagem nem de emendas.
        self.simular(modo='manual', trechos=[{'inicio': 10.0, 'fim': 40.0}])
        self.montar.assert_not_called()
        self.assertEqual([b.get('emendas') for b in self.bases], [None])

    def test_youtube_contexto_baixa_o_audio(self):
        self.simular(youtube=True, modo='contexto')
        self.preparar_youtube.assert_called_once()

    def test_validacao_rejeita_video_sem_audio(self):
        dados = json.dumps({'streams': [{'codec_type': 'video'}], 'format': {'duration': '5'}})
        with patch.object(pipeline, 'executar_comando', return_value=subprocess.CompletedProcess([], 0, dados, '')):
            with self.assertRaises(RuntimeError):
                pipeline.validar_video('incompleto.mp4')

    def test_preview_so_publica_apos_ffmpeg(self):
        with tempfile.TemporaryDirectory() as pasta:
            root = Path(pasta)
            origem = root / 'local.mp4'
            origem.write_bytes(b'local')
            def render(cmd, **kwargs):
                self.assertFalse((root / 'preview.mp4').exists())
                Path(cmd[-1]).write_bytes(b'preview')
                return subprocess.CompletedProcess(cmd, 0, b'', b'')
            with patch.object(pipeline, 'PASTA_TEMP', pasta), patch.object(pipeline, 'executar_comando', side_effect=render), patch.object(pipeline, 'validar_video'):
                self.assertTrue(pipeline.gerar_preview_estudio(str(origem), 'preview.mp4'))
            self.assertEqual((root / 'preview.mp4').read_bytes(), b'preview')
            self.assertFalse(any(item.is_dir() for item in root.iterdir()))


if __name__ == '__main__':
    unittest.main()



class SemAudioTests(unittest.TestCase):
    def test_tem_trilha_pelo_ffprobe(self):
        from core import execution
        with patch.object(execution, 'executar_comando', return_value=subprocess.CompletedProcess([], 0, '', '')):
            self.assertFalse(execution.tem_trilha('video.mp4', 'a'))
        with patch.object(execution, 'executar_comando', return_value=subprocess.CompletedProcess([], 0, '1' + chr(10), '')) as cmd:
            self.assertTrue(execution.tem_trilha('video.mp4', 'v'))
        self.assertIn('v', cmd.call_args.args[0])
        # Sem conseguir medir, não bloqueia: o erro real (se houver) aparece depois.
        with patch.object(execution, 'executar_comando', return_value=subprocess.CompletedProcess([], 1, '', 'erro')):
            self.assertTrue(execution.tem_trilha('video.mp4', 'a'))


class UrlDoVideoTests(unittest.TestCase):
    def test_url_do_topo_so_de_audio_nao_vira_video(self):
        # YouTube restrito: o "melhor" formato é só áudio; há um 360p com imagem na lista.
        info = {'url': 'https://a/audio', 'vcodec': 'none', 'acodec': 'opus',
                'formats': [{'url': 'https://a/audio', 'vcodec': 'none', 'acodec': 'opus'},
                            {'url': 'https://v/360', 'vcodec': 'avc1', 'acodec': 'none', 'height': 360},
                            {'url': 'https://s/sb', 'vcodec': 'none', 'ext': 'mhtml'}]}
        self.assertEqual(pipeline.url_do_video(info), 'https://v/360')

    def test_maior_ate_1080p_e_nao_4k(self):
        info = {'formats': [{'url': 'https://v/720', 'vcodec': 'vp9', 'height': 720},
                            {'url': 'https://v/1080', 'vcodec': 'vp9', 'height': 1080},
                            {'url': 'https://v/2160', 'vcodec': 'vp9', 'height': 2160}]}
        self.assertEqual(pipeline.url_do_video(info), 'https://v/1080')

    def test_so_audio_nao_tem_video(self):
        info = {'url': 'https://a/audio', 'vcodec': 'none', 'formats': [{'url': 'https://a/audio', 'vcodec': 'none'}]}
        self.assertIsNone(pipeline.url_do_video(info))
        with patch.object(pipeline, 'extrair_info', return_value=info), patch.object(pipeline, 'recusar_live'):
            with self.assertRaises(ValueError) as erro:
                pipeline.obter_stream_youtube('https://youtu.be/x')
        self.assertIn('VPN', str(erro.exception))


class LegendaDoCorteTests(unittest.TestCase):
    """Escolhas da legenda na Marca do Canal chegando ao render de cada corte."""

    def renderizar(self, opcoes):
        usados = []

        class Parar(Exception):
            pass

        def compor(config, w, h, filtro, segmentos):
            usados.append(filtro)
            raise Parar
        corte = dict(trecho_path='trecho.mp4', duracao=2, palavras=[dict(start=0, end=.5, word='Mano')])
        with tempfile.TemporaryDirectory() as pasta, \
                patch.object(pipeline, 'segmentos_do_corte', return_value=[]), \
                patch.object(pipeline, 'filtro_legenda', return_value=',legenda'), \
                patch.object(pipeline, 'escrever_legenda') as escrever, \
                patch.object(pipeline, 'compor_video', side_effect=compor):
            with self.assertRaises(Parar):
                pipeline._renderizar_corte(0, corte, pasta_temp=pasta, timestamp_sessao='t', config_estudio={},
                                           marca=None, estilo='destaque', opcoes_legenda=opcoes,
                                           orig_w=1920, orig_h=1080, execucao=None)
        return usados[0], escrever

    def test_altura_arrastada_chega_ao_arquivo_da_legenda(self):
        filtro, escrever = self.renderizar(dict(posicao_legenda='manual', altura_legenda=70, mostrar_legenda=True))
        self.assertEqual(filtro, ',legenda')
        self.assertAlmostEqual(escrever.call_args.kwargs['centro'], .7)

    def test_sem_legenda_o_corte_sai_sem_legenda_queimada(self):
        filtro, escrever = self.renderizar(dict(posicao_legenda='manual', altura_legenda=70, mostrar_legenda=False))
        self.assertEqual(filtro, '')
        escrever.assert_not_called()
