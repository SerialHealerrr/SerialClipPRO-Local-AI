import json
import shutil
import subprocess
import tempfile
from contextlib import ExitStack
from pathlib import Path
from unittest import TestCase, skipUnless
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from core import review
from core.erros import ErroFFmpeg
from core.execution import reservar_execucao, finalizar_execucao, reservar_manutencao, liberar_manutencao
from api.review import router


class ReviewTests(TestCase):
    def setUp(self):
        self.stack = ExitStack()
        self.addCleanup(self.stack.close)
        self.root = Path(self.stack.enter_context(tempfile.TemporaryDirectory()))
        for nome, valor in [('DATA_DIR', self.root), ('ROOT', self.root/'cache_revisao'),
                            ('PASTA_DESTINO', str(self.root/'finais')), ('PASTA_EXPORTADOS', str(self.root/'exportados')),
                            ('PASTA_TEMP', str(self.root/'temp_clip_cache'))]:
            self.stack.enter_context(patch.object(review, nome, valor))
        Path(review.PASTA_DESTINO).mkdir()
        Path(review.PASTA_EXPORTADOS).mkdir()
        self.original = self.root/'original.mp4'
        self.original.write_bytes(b'original')
        self.corte = dict(trecho_path=str(self.original), duracao=1,
                          palavras=[dict(start=0, end=.8, word='Teste')])
        app = FastAPI()
        app.include_router(router)
        self.client = TestClient(app)

    def guardar(self, nome='corte.mp4', sessao='sessao1'):
        return review.guardar(self.corte, nome, {}, None, 320, 180, sessao)

    def test_isolamento_limpeza_e_preservacao(self):
        a = self.guardar()
        self.original.write_bytes(b'outra execucao')
        b = self.guardar('novo.mp4', 'sessao2')
        self.assertNotEqual(a, b)
        self.assertEqual((review.pasta(a)/'original.mp4').read_bytes(), b'original')
        final = Path(review.PASTA_DESTINO)/'corte.mp4'
        final.write_bytes(b'final')
        exportado = Path(review.PASTA_EXPORTADOS)/'corte.mp4'
        exportado.write_bytes(b'exportado')
        self.assertEqual(review.listar()[0]['id'], a)
        # Só a base de novo.mp4 é descartável: o corte dela não existe mais.
        self.assertEqual(review.estatisticas()['bases'], 1)
        self.assertEqual(review.estatisticas()['mantidas'], 1)
        self.assertEqual(self.client.delete('/revisao/cache').status_code, 200)
        self.assertEqual(final.read_bytes(), b'final')
        self.assertEqual(exportado.read_bytes(), b'exportado')
        self.assertEqual(review.listar()[0]['id'], a)
        self.assertFalse(review.pasta(b).exists())

    def test_listar_conta_os_efeitos_de_cada_corte(self):
        # O selo "N efeito(s)" dos cards da Revisão e da Edição vem desta contagem.
        a = self.guardar()
        (Path(review.PASTA_DESTINO)/'corte.mp4').write_bytes(b'final')
        self.assertEqual(review.listar()[0]['efeitos'], 0)
        arquivo = review.pasta(a)/'dados.json'
        dados = json.loads(arquivo.read_text(encoding='utf-8'))
        dados['efeitos'] = [{'tipo': 'flash', 'inicio': 1, 'fim': 1.4}, {'tipo': 'zoom', 'inicio': 2, 'fim': 3}]
        arquivo.write_text(json.dumps(dados), encoding='utf-8')
        self.assertEqual(review.listar()[0]['efeitos'], 2)

    def test_limpar_cache_so_remove_o_descartavel(self):
        so_exportado = self.guardar('exportado.mp4')
        (Path(review.PASTA_EXPORTADOS)/'exportado.mp4').write_bytes(b'x')
        orfa = self.guardar('apagado.mp4')
        quebrada = review.ROOT/('f' * 32)
        quebrada.mkdir()
        pendente = review.ROOT/'pendente_abc'
        pendente.mkdir()
        temp = Path(review.PASTA_TEMP)
        temp.mkdir()
        (temp/'.gitkeep').write_bytes(b'')
        for nome in ['preview_twitch_1_30m_10s.mp4', 'preview_twitch_2_6trechos.mp4',
                     'preview_twitch_3_6trechos.mp4', 'preview_twitch_4_6trechos.mp4']:
            (temp/nome).write_bytes(b'12345')
        (temp/'pipeline_sobra').mkdir()
        (temp/'pipeline_sobra'/'trecho.mp4').write_bytes(b'123')
        (temp/'preview_job_sobra').mkdir()
        dados = review.estatisticas('preview_twitch_3_6trechos.mp4', {'preview_twitch_4_6trechos.mp4'})
        self.assertEqual((dados['bases'], dados['mantidas']), (3, 1))
        self.assertEqual(dados['bytes_temporarios'], 13)
        liberados = review.limpar('preview_twitch_3_6trechos.mp4', {'preview_twitch_4_6trechos.mp4'})
        self.assertGreater(liberados, 13)
        self.assertTrue(review.pasta(so_exportado).exists())
        for removido in [review.pasta(orfa), quebrada, pendente, temp/'pipeline_sobra',
                         temp/'preview_twitch_1_30m_10s.mp4', temp/'preview_twitch_2_6trechos.mp4']:
            self.assertFalse(removido.exists(), removido)
        # Fica o preview aberto no estúdio, o que está sendo gerado, a pasta dele e o .gitkeep.
        for mantido in ['preview_twitch_3_6trechos.mp4', 'preview_twitch_4_6trechos.mp4', 'preview_job_sobra', '.gitkeep']:
            self.assertTrue((temp/mantido).exists(), mantido)
        self.assertEqual(review.estatisticas()['bases'], 0)

    def test_limpar_cache_remove_so_as_copias_antigas_da_atividade(self):
        logs = self.root / 'logs'
        logs.mkdir()
        for nome in ('desktop.log', 'desktop.log.1', 'desktop.log.2', 'errors.log', 'errors.log.1', 'models-setup.log'):
            (logs / nome).write_bytes(b'x' * 100)
        self.assertEqual(review.estatisticas()['bytes_registros'], 200)
        self.assertEqual(review.limpar(), 200)
        # O desktop.log atual está aberto pelo app; o errors.log e as cópias vão anexados nos Issues.
        self.assertEqual(sorted(p.name for p in logs.iterdir()),
                         ['desktop.log', 'errors.log', 'errors.log.1', 'models-setup.log'])
        self.assertEqual(review.estatisticas()['bytes_registros'], 0)

    def test_limpar_cache_remove_transcricoes_e_relatorios_sem_uso_recente(self):
        import os
        import time
        from core import transcription
        from core.config import estado_pipeline
        antigo = time.time() - (review.DIAS_SEM_USO + 5) * 86400
        transcricoes, relatorios = self.root / 'transcricoes', self.root / 'relatorios_curadoria'
        (transcricoes / 'amostras').mkdir(parents=True)
        relatorios.mkdir()
        arquivos = {
            'velha': transcricoes / 'amostras' / 'velha.json', 'recente': transcricoes / 'recente.json',
            'reusada': transcricoes / 'reusada.json', 'relatorio_velho': relatorios / ('a' * 32 + '.json'),
            'ultimo': relatorios / ('b' * 32 + '.json'), 'ultimo_amostras': relatorios / ('b' * 32 + '_amostras.json'),
        }
        # Arquivo que não é cache do app (o .gitkeep do repositório), mesmo antigo, fica.
        arquivos['gitkeep'] = relatorios / '.gitkeep'
        for nome, arquivo in arquivos.items():
            arquivo.write_text('{"x": 1}', encoding='utf-8')
            if nome != 'recente':
                os.utime(arquivo, (antigo, antigo))
        # Uma transcrição reaproveitada numa execução renova a data e fica.
        self.assertEqual(transcription.ler_json(arquivos['reusada']), {'x': 1})
        with patch.dict(estado_pipeline, {'relatorio_curadoria': '/api/relatorios-curadoria/' + 'b' * 32 + '.json'}):
            self.assertEqual(review.estatisticas()['bytes_antigos'], 2 * len('{"x": 1}'))
            review.limpar()
        sobraram = {nome for nome, arquivo in arquivos.items() if arquivo.exists()}
        # O relatório da última execução (link do Monitoramento) fica sempre, mesmo antigo.
        self.assertEqual(sobraram, {'recente', 'reusada', 'ultimo', 'ultimo_amostras', 'gitkeep'})

    def test_limpar_cache_recusa_pasta_trocada(self):
        with patch.object(review, 'PASTA_TEMP', str(self.root/'outra')):
            with self.assertRaises(ValueError):
                review.estatisticas()

    def test_exclusao_mutua_e_validacao(self):
        identificador = self.guardar()
        execucao = reservar_execucao()
        self.assertIsNotNone(execucao)
        try:
            self.assertEqual(self.client.delete('/revisao/cache').status_code, 409)
            self.assertEqual(self.client.post(f'/revisao/clips/{identificador}', json={'revisao': 0, 'legendas': []}).status_code, 409)
        finally:
            finalizar_execucao(execucao)
        self.assertTrue(reservar_manutencao())
        try:
            self.assertIsNone(reservar_execucao())
        finally:
            liberar_manutencao()
        with self.assertRaises(ValueError):
            review.pasta('../fora')
        with self.assertRaises(ValueError):
            review.aplicar(identificador, [dict(start=.8, end=2, text='fora')], 0)
        with self.assertRaises(ValueError):
            review.aplicar(identificador, [], 99)

    def test_falha_preserva_final_e_edicao(self):
        identificador = self.guardar()
        final = Path(review.PASTA_DESTINO)/'corte.mp4'
        final.write_bytes(b'final anterior')
        with patch.object(review, 'executar_comando', return_value=subprocess.CompletedProcess([], 1, '', 'falha')):
            with self.assertRaises(RuntimeError):
                review.aplicar(identificador, [], 0)
        self.assertEqual(final.read_bytes(), b'final anterior')
        self.assertEqual(review.carregar(identificador)['revisao'], 0)

    def test_falha_do_render_mostra_resumo_e_registra_detalhe_sem_alterar_corte(self):
        from core import interface
        identificador = self.guardar()
        final = Path(review.PASTA_DESTINO)/'corte.mp4'
        final.write_bytes(b'final anterior')
        detalhe = 'ffmpeg version teste\nNo space left on device\nConversion failed!'
        for idioma, mensagem in [('pt-BR', 'Falha ao gerar o corte revisado'),
                                  ('en', 'Failed to generate the revised clip')]:
            with self.subTest(idioma=idioma), \
                    patch.object(interface, 'idioma', return_value=idioma), \
                    patch.object(review, 'renderizar', return_value=(None, subprocess.CompletedProcess([], 1, '', detalhe))), \
                    patch.object(review, 'medir_volume', return_value=None), \
                    patch('api.review.registro.erro') as registrar:
                with self.assertRaises(ErroFFmpeg) as falha:
                    review.aplicar(identificador, [], 0)
                self.assertEqual(falha.exception.detalhe, detalhe)
                resposta = self.client.post(f'/revisao/clips/{identificador}',
                                            json={'revisao': 0, 'legendas': []})
                self.assertEqual(resposta.status_code, 200)
                estado = self.client.get('/revisao/status').json()
                self.assertIn(mensagem, estado['erro'])
                self.assertNotIn('ffmpeg version', estado['erro'])
                self.assertNotIn('Conversion failed!', estado['erro'])
                self.assertFalse(estado['executando'])
                registrar.assert_called_once()
                self.assertEqual(registrar.call_args.args[0], 'ffmpeg')
                self.assertIn(detalhe, registrar.call_args.args[1])
                self.assertEqual(final.read_bytes(), b'final anterior')
                self.assertEqual(review.carregar(identificador)['revisao'], 0)

    def test_legenda_animada_usa_tempos_reais_e_estima_frases_editadas(self):
        self.corte['palavras'] = [dict(start=0, end=.2, word='Mano'), dict(start=.3, end=.5, word='eu'),
                                  dict(start=.6, end=.8, word='caí.'), dict(start=1.0, end=1.4, word='Socorro.')]
        self.corte['duracao'] = 2
        identificador = self.guardar()
        guardado = review.carregar(identificador)['legendas']
        self.assertEqual(guardado[0]['palavras'][1], dict(start=.3, end=.5, word='eu'))
        escritos = []
        with patch.object(review, 'escrever_ass', side_effect=lambda caminho, grupos, estilo, centro=False, titulo='': escritos.append((grupos, estilo))),                 patch.object(review, 'config_legenda', return_value=dict(estilo_legenda='destaque', posicao_legenda='automatica')),                 patch.object(review, 'executar_comando', return_value=subprocess.CompletedProcess([], 1, '', 'falha')):
            with self.assertRaises(RuntimeError):
                review.aplicar(identificador, [{k: guardado[0][k] for k in ('start', 'end', 'text')},
                                               dict(start=1.0, end=1.4, text='Socorro, gente!')], 0)
        grupos, estilo = escritos[0]
        self.assertEqual(estilo, 'destaque')
        self.assertEqual(grupos[0], guardado[0]['palavras'])
        self.assertEqual([p['word'] for p in grupos[1]], ['Socorro,', 'gente!'])

    def test_sem_legenda_refaz_o_corte_sem_legenda_queimada(self):
        identificador = self.guardar()
        guardado = review.carregar(identificador)['legendas']
        frases = [{k: g[k] for k in ('start', 'end', 'text')} for g in guardado]
        for mostrar, esperado in ((True, ',legenda'), (False, '')):
            with self.subTest(mostrar=mostrar):
                filtros = []
                opcoes = dict(estilo_legenda='destaque', posicao_legenda='manual', altura_legenda=60,
                              mostrar_legenda=mostrar)
                with patch.object(review, 'config_legenda', return_value=opcoes), \
                        patch.object(review, 'filtro_legenda', return_value=',legenda'), \
                        patch.object(review, 'compor_video', side_effect=lambda c, w, h, filtro, s: filtros.append(filtro) or ('', 0)), \
                        patch.object(review, 'executar_comando', return_value=subprocess.CompletedProcess([], 1, '', 'falha')):
                    with self.assertRaises(RuntimeError):
                        review.aplicar(identificador, frases, 0)
                self.assertEqual(filtros, [esperado])

    def test_titulo_vem_da_curadoria_vale_sem_legenda_e_fica_salvo_so_apos_render_valido(self):
        self.corte['curadoria'] = {'titulo': '  O {chefe} caiu\nde novo  '}
        identificador = self.guardar()
        self.assertEqual(review.carregar(identificador)['titulo'], 'O (chefe) caiu de novo')
        opcoes = dict(estilo_legenda='destaque', posicao_legenda='automatica', mostrar_legenda=False,
                      mostrar_titulo=True, altura_titulo=20)
        for titulo, esperado in ((None, 'O (chefe) caiu de novo'), ('Outro título', 'Outro título'), ('', None)):
            with self.subTest(titulo=titulo):
                escritos, filtros = [], []
                with patch.object(review, 'config_legenda', return_value=opcoes), \
                        patch.object(review, 'escrever_ass', side_effect=lambda c, g, e, centro=False, titulo='': escritos.append((g, titulo))), \
                        patch.object(review, 'filtro_legenda', return_value=',legenda'), \
                        patch.object(review, 'compor_video', side_effect=lambda c, w, h, filtro, s: filtros.append(filtro) or ('', 0)), \
                        patch.object(review, 'executar_comando', return_value=subprocess.CompletedProcess([], 1, '', 'falha')):
                    with self.assertRaises(RuntimeError):
                        review.aplicar(identificador, [dict(start=0, end=.8, text='Teste')], 0, titulo=titulo)
                grupos, linha = escritos[0]
                self.assertEqual(grupos, [])  # Legenda desligada: só o título vai para o arquivo.
                if esperado:
                    self.assertTrue(linha.endswith(esperado + '\n'), linha)
                    self.assertEqual(filtros, [',legenda'])
                else:
                    self.assertEqual((linha, filtros), ('', ['']))
        # O render falhou: o título salvo continua o de antes.
        self.assertEqual(review.carregar(identificador)['titulo'], 'O (chefe) caiu de novo')

    def test_altura_da_legenda_do_corte_substitui_a_da_marca(self):
        identificador = self.guardar()
        # Uma altura salva antes neste corte (de um render válido anterior).
        arquivo = review.pasta(identificador)/'dados.json'
        dados = review.carregar(identificador)
        review.salvar_json(arquivo, {**dados, 'altura_legenda': 40})
        opcoes = dict(estilo_legenda='destaque', posicao_legenda='embaixo', altura_legenda=70, mostrar_legenda=True)
        for pedida, esperado in ((..., .40), (None, False), (62.5, .625)):
            with self.subTest(pedida=pedida):
                centros = []
                extra = {} if pedida is ... else {'altura_legenda': pedida}
                with patch.object(review, 'config_legenda', return_value=opcoes), \
                        patch.object(review, 'escrever_ass', side_effect=lambda c, g, e, centro=False, titulo='': centros.append(centro)), \
                        patch.object(review, 'filtro_legenda', return_value=',legenda'), \
                        patch.object(review, 'executar_comando', return_value=subprocess.CompletedProcess([], 1, '', 'falha')):
                    with self.assertRaises(RuntimeError):
                        review.aplicar(identificador, [dict(start=0, end=.8, text='Teste')], 0, **extra)
                self.assertEqual(centros, [esperado])
        # O render falhou: a altura salva continua a de antes.
        self.assertEqual(review.carregar(identificador)['altura_legenda'], 40)

    def test_api_altura_da_legenda_ausente_nula_ou_numero(self):
        identificador = self.guardar()
        for corpo, esperado in (({}, ...), ({'altura_legenda': None}, None), ({'altura_legenda': 33}, 33)):
            with self.subTest(corpo=corpo), patch.object(review, 'aplicar') as aplicar:
                resposta = self.client.post(f'/revisao/clips/{identificador}', json={'revisao': 0, 'legendas': [], **corpo})
                self.assertEqual(resposta.status_code, 200, resposta.text)
                self.assertEqual(aplicar.call_args.kwargs['altura_legenda'], esperado)
        for fora in (2, 99):
            resposta = self.client.post(f'/revisao/clips/{identificador}', json={'revisao': 0, 'legendas': [], 'altura_legenda': fora})
            self.assertEqual(resposta.status_code, 422)

    def test_api_recusa_titulo_com_quebra_de_linha_ou_comando(self):
        identificador = self.guardar()
        for titulo in ('linha\noutra', '{\\b1}negrito', 'x' * 71):
            with self.subTest(titulo=titulo):
                resposta = self.client.post(f'/revisao/clips/{identificador}',
                                            json={'revisao': 0, 'legendas': [], 'titulo': titulo})
                self.assertEqual(resposta.status_code, 422)

    ENQUADRAMENTO = dict(modo_estudio_ativo=True, foco_conteudo=20,
                         crop_jogo=dict(x=0, y=0, w=100, h=100), crop_webcam=dict(x=70, y=60, w=25, h=25))

    def test_enquadramento_individual_so_vale_apos_render_valido(self):
        identificador = self.guardar()
        usados = []
        compor = review.compor_video
        with patch.object(review, 'compor_video', side_effect=lambda config, *a: usados.append(config) or compor(config, *a)),                 patch.object(review, 'executar_comando', return_value=subprocess.CompletedProcess([], 1, '', 'falha')):
            with self.assertRaises(RuntimeError):
                review.aplicar(identificador, [], 0, self.ENQUADRAMENTO)
        self.assertEqual(usados[0]['crop_webcam'], self.ENQUADRAMENTO['crop_webcam'])
        self.assertEqual(usados[0]['foco_conteudo'], 20)
        # Render que falhou não muda a config guardada da base.
        self.assertEqual(review.carregar(identificador)['config'], {})

    def test_api_recusa_enquadramento_fora_do_video(self):
        identificador = self.guardar()
        fora = dict(self.ENQUADRAMENTO, crop_webcam=dict(x=90, y=60, w=25, h=25))
        resposta = self.client.post(f'/revisao/clips/{identificador}',
                                    json={'revisao': 0, 'legendas': [], 'enquadramento': fora})
        self.assertEqual(resposta.status_code, 422)

    @skipUnless(shutil.which('ffmpeg'), 'FFmpeg ausente')
    def test_revisao_real_do_original_sem_alterar_exportado(self):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=blue:s=320x180:r=5:d=1',
                        '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', '-c:v', 'libx264',
                        '-c:a', 'aac', '-shortest', str(self.original)], check=True, capture_output=True, timeout=30)
        identificador = self.guardar()
        exportado = Path(review.PASTA_EXPORTADOS)/'corte.mp4'
        exportado.write_bytes(b'exportado anterior')
        resposta = self.client.post(f'/revisao/clips/{identificador}', json={'revisao': 0,
            'legendas': [dict(start=0, end=.9, text='Legenda corrigida')], 'enquadramento': self.ENQUADRAMENTO})
        self.assertEqual(resposta.status_code, 200)
        self.assertIsNone(self.client.get('/revisao/status').json()['erro'])
        salvo = review.carregar(identificador)
        self.assertEqual(salvo['legendas'][0]['text'], 'Legenda corrigida')
        self.assertEqual(salvo['config']['crop_webcam'], self.ENQUADRAMENTO['crop_webcam'])
        self.assertTrue(salvo['config']['enquadramento_feito'])
        self.assertEqual(exportado.read_bytes(), b'exportado anterior')
        self.assertGreater((Path(review.PASTA_DESTINO)/'corte.mp4').stat().st_size, 1000)
        self.assertTrue((review.pasta(identificador)/'original.mp4').is_file())
