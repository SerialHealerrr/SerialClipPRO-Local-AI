from itertools import pairwise
import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import MagicMock, patch

from pydantic import ValidationError
import wave

from core import curation, execution, transcription, context_pipeline
from core.execution import Execucao, PipelineCancelado


def segmentos(total=40):
    return [{"id": f"s{i:06d}", "start": i*10., "end": i*10.+9.,
             "text": "Tomei stun, usei uma skill e ganhei o duelo." if i % 2 else "O chat pediu para apagar, cinco subs e eu apago tudo."}
            for i in range(total)]


def momento(a, b, nota=4, avaliacao="recomendado"):
    return {"inicio_id": a, "fim_id": b, "categoria": "chat_humor", "avaliacao": avaliacao,
            "interesse": nota, "clareza": nota, "desfecho": nota, "motivo": "Pedido do chat seguido de resposta bem-humorada.", "titulo": "O chat pediu demais", "fala_chave": "O chat pediu para apagar"}


def resposta(momentos):
    return {"message": {"content": json.dumps({"momentos": momentos})}}


class CuradoriaTests(unittest.TestCase):
    def test_janelas_cobrem_toda_vod_sem_truncar_texto(self):
        segs = segmentos(400)
        janelas = list(curation.criar_janelas(segs, limite_chars=1500))
        self.assertEqual({s['id'] for j in janelas for s in j}, {s['id'] for s in segs})
        self.assertTrue(any(set(s['id'] for s in a) & set(s['id'] for s in b) for a, b in pairwise(janelas)))

    def test_avalia_fim_da_vod_antes_de_aplicar_limite(self):
        segs = segmentos(40)
        def avaliar(**kwargs):
            janela = json.loads(kwargs['messages'][1]['content'])['segmentos']
            nota = 5 if janela[0]['start'] > 150 else 2
            return resposta([momento(janela[0]['id'], janela[2]['id'], nota)])
        with patch.object(curation.ollama, 'Client') as cliente:
            cliente.return_value.chat.side_effect = avaliar
            rel = curation.analisar_contexto({'duracao': 400, 'segmentos': segs}, 1, Execucao())
            self.assertEqual(cliente.return_value.chat.call_count, len(rel['janelas']))
            self.assertGreater(rel['selecionados'][0]['inicio'], 150)

    def test_titulo_sugerido_chega_ao_corte_selecionado(self):
        # O título vai no schema exigido do Ollama e segue do momento até o corte escolhido,
        # que o pipeline grava no vídeo (Título no vídeo ligado na Marca do Canal).
        self.assertIn('titulo', curation.Resposta.model_json_schema()['$defs']['Momento']['required'])
        self.assertIn('titulo:', curation.PROMPT)
        with patch.object(curation.ollama, 'Client') as cliente:
            cliente.return_value.chat.return_value = resposta([momento('s000000', 's000002')])
            rel = curation.analisar_contexto({'duracao': 40, 'segmentos': segmentos(4)}, 1, Execucao())
        self.assertEqual(rel['prompt_versao'], 6)
        self.assertEqual(rel['selecionados'][0]['titulo'], 'O chat pediu demais')

    def test_resposta_sem_titulo_e_invalida(self):
        sem_titulo = {k: v for k, v in momento('s000000', 's000002').items() if k != 'titulo'}
        with self.assertRaises(ValidationError):
            curation.Resposta.model_validate({'momentos': [sem_titulo]})

    def test_ids_inventados_nao_viram_cortes_aprovados(self):
        with patch.object(curation.ollama, 'Client') as cliente:
            cliente.return_value.chat.return_value = resposta([momento('inexistente', 's000002')])
            rel = curation.analisar_contexto({'duracao': 40, 'segmentos': segmentos(4)}, 1, Execucao())
        self.assertEqual(rel['selecionados'][0]['avaliacao'], 'sugestao')
        self.assertIn('inválidos', rel['janelas'][0]['decisoes'][0]['validacao'])

    def test_ollama_falhando_gera_revisao_identificada(self):
        with patch.object(curation.ollama, 'Client') as cliente:
            cliente.return_value.chat.side_effect = RuntimeError('offline')
            rel = curation.analisar_contexto({'duracao': 40, 'segmentos': segmentos(4)}, 2, Execucao())
        self.assertEqual(rel['janelas'][0]['estado'], 'nao_avaliado')
        self.assertTrue(rel['selecionados'])
        self.assertTrue(all(c['avaliacao'] == 'sugestao' for c in rel['selecionados']))

    def test_vazio_da_ia_nao_elimina_todas_as_falas(self):
        with patch.object(curation.ollama, 'Client') as cliente:
            cliente.return_value.chat.return_value = resposta([])
            rel = curation.analisar_contexto({'duracao': 40, 'segmentos': segmentos(4)}, 1, Execucao())
        self.assertEqual(len(rel['selecionados']), 1)
        self.assertEqual(rel['selecionados'][0]['avaliacao'], 'sugestao')

    def test_sem_fala_nao_inventa_momentos(self):
        with patch.object(curation.ollama, 'Client') as cliente:
            rel = curation.analisar_contexto({'duracao': 40, 'segmentos': []}, 1, Execucao())
            cliente.return_value.chat.assert_not_called()
        self.assertEqual(rel['selecionados'], [])

    def test_remove_sobreposicao_mas_permite_combates_proximos(self):
        def c(a, b, nota):
            return {'inicio': a, 'fim': b, 'avaliacao': 'recomendado', 'nota': nota}
        lista = [c(0, 30, 5), c(10, 35, 4), c(35, 60, 3)]
        self.assertEqual(curation.selecionar(lista, 3), [lista[0], lista[2]])
        self.assertEqual(lista[1]['selecao'], 'sobreposto')

    def test_cancelamento_nao_vira_sugestao(self):
        execucao = Execucao()
        def cancelar(**_):
            execucao.cancelamento.set()
            return resposta([])
        with patch.object(curation.ollama, 'Client') as cliente:
            cliente.return_value.chat.side_effect = cancelar
            with self.assertRaises(PipelineCancelado):
                curation.analisar_contexto({'duracao': 40, 'segmentos': segmentos(4)}, 1, execucao)


class TranscricaoTests(unittest.TestCase):
    def test_blocos_timestamps_glossario_e_cache(self):
        with tempfile.TemporaryDirectory() as pasta:
            root = Path(pasta)
            def extrair(cmd, **kwargs):
                for i in range(2):
                    with wave.open(cmd[-1] % i, 'wb') as wav:
                        wav.setnchannels(1)
                        wav.setsampwidth(2)
                        wav.setframerate(16000)
                        wav.writeframes(b'\0\0' * 16000 * 2)
                return SimpleNamespace(returncode=0)
            def transcrever(*args, **kwargs):
                palavra = SimpleNamespace(start=0.5, end=1., word='stun')
                return iter([SimpleNamespace(start=0., end=2., text='Tomei stun', words=[palavra])]), None
            with patch.object(transcription, 'CACHE_DIR', root / 'cache'), patch.object(execution, 'executar_comando', side_effect=extrair), patch.object(transcription, 'carregar_modelo') as modelo:
                modelo.return_value.transcribe.side_effect = transcrever
                dados, cache = transcription.transcrever_completo('cdn', 'https://twitch.tv/videos/1', pasta, Execucao(), 'stun')
                self.assertEqual(dados['duracao'], 4)
                self.assertEqual(dados['palavras'][1]['start'], 2.5)
                modelo.assert_called_once_with()
                self.assertEqual(modelo.return_value.transcribe.call_args.kwargs['hotwords'], 'stun')
                segundo, _ = transcription.transcrever_completo('outra-cdn', 'https://twitch.tv/videos/1', pasta, Execucao(), 'stun')
                self.assertEqual(segundo, dados)
                self.assertEqual(modelo.call_count, 1)
                self.assertTrue(Path(cache).is_file())
                self.assertNotEqual(transcription.chave_transcricao('fonte', 'stun'), transcription.chave_transcricao('fonte', 'skill'))

    def test_cancelamento_nao_salva_cache_parcial(self):
        execucao = Execucao()
        execucao.cancelamento.set()
        with tempfile.TemporaryDirectory() as pasta, patch.object(transcription, 'CACHE_DIR', Path(pasta)):
            with self.assertRaises(PipelineCancelado):
                transcription.transcrever_completo('fonte', 'fonte', pasta, execucao)
            self.assertEqual(list(Path(pasta).iterdir()), [])


class ContextPipelineTests(unittest.TestCase):
    def rodar_twitch(self, executar, resolver):
        dados = {'duracao': 100, 'palavras': []}
        resultado = {'selecionados': [{'inicio': 20, 'fim': 40, 'avaliacao': 'revisar'}], 'janelas': []}
        with tempfile.TemporaryDirectory() as pasta, patch.object(context_pipeline, 'REPORT_DIR', Path(pasta) / 'relatorios'), patch.object(context_pipeline, 'transcrever_completo', return_value=(dados, 'cache.json')), patch.object(context_pipeline, 'analisar_contexto', return_value=resultado), patch.object(context_pipeline, 'ESPERA_NOVA_TENTATIVA', 0), patch.object(context_pipeline, 'executar_comando', side_effect=executar) as comando:
            context_pipeline.preparar_cortes_contextuais('twitch', 'cdn-antiga', 'cdn-antiga', pasta, 1, Execucao(), 0, '', resolver_video=resolver)
        # Só os downloads: o corte local do trecho exato não vai à plataforma.
        return [c.args[0] for c in comando.call_args_list if 'ampliado_contexto' not in c.args[0][c.args[0].index('-i') + 1]]

    def test_links_validos_nao_consultam_a_plataforma_de_novo(self):
        # Cada consulta pode esbarrar num bloqueio (o "not a bot" do YouTube), mesmo com os links ainda válidos.
        resolver = MagicMock(side_effect=AssertionError('consultou a plataforma sem precisar'))
        downloads = self.rodar_twitch(lambda cmd, **_: SimpleNamespace(returncode=0, stderr=''), resolver)
        resolver.assert_not_called()
        self.assertEqual(len(downloads), 1)
        self.assertIn('cdn-antiga', downloads[0])

    def test_link_vencido_renova_video_e_audio_juntos_na_twitch(self):
        def executar(cmd, **_):
            vencido = 'cdn-antiga' in cmd
            return SimpleNamespace(returncode=1 if vencido else 0, stderr='Server returned 403 Forbidden' if vencido else '')

        downloads = self.rodar_twitch(executar, lambda: 'cdn-nova')
        self.assertEqual(len(downloads), 2)
        self.assertNotIn('cdn-antiga', downloads[1])
        self.assertEqual(downloads[1].count('-i'), 1)
        self.assertIn('cdn-nova', downloads[1])

    def test_audio_separado_legendas_relativas_e_relatorio(self):
        dados = {'duracao': 100, 'palavras': [
            {'start': 19, 'end': 21, 'word': 'antes'},
            {'start': 22, 'end': 23, 'word': 'stun'},
            {'start': 39, 'end': 42, 'word': 'fim'},
            {'start': 60, 'end': 61, 'word': 'fora'},
        ]}
        resultado = {'selecionados': [{'inicio': 20, 'fim': 40, 'avaliacao': 'revisar'}], 'janelas': [{'estado': 'analisado'}]}
        with tempfile.TemporaryDirectory() as pasta, patch.object(context_pipeline, 'REPORT_DIR', Path(pasta) / 'relatorios'), patch.object(context_pipeline, 'transcrever_completo', return_value=(dados, 'cache.json')), patch.object(context_pipeline, 'analisar_contexto', return_value=resultado), patch.object(context_pipeline, 'executar_comando', return_value=SimpleNamespace(returncode=0)) as comando:
            cortes = context_pipeline.preparar_cortes_contextuais('entrada', 'audio', 'video', pasta, 1, Execucao(), 0, '')
            self.assertIn('1:a:0', comando.call_args_list[0].args[0])
            # Todo trecho extraído sai em 8 bits (core/cores.py): base da Revisão que o player e as placas aceitam.
            extracao = comando.call_args_list[0].args[0]
            self.assertEqual(extracao[extracao.index('-vf') + 1], 'format=yuv420p')
            self.assertEqual([p['start'] for p in cortes[0]['palavras']], [0, 2, 19])
            self.assertEqual(cortes[0]['palavras'][-1]['end'], 20)
            report = next((Path(pasta) / 'relatorios').glob('*.json'))
            self.assertEqual(json.loads(report.read_text(encoding='utf-8'))['estado'], 'selecao_concluida')


class ExtracaoTravadaTests(unittest.TestCase):
    dados = {'duracao': 100, 'palavras': []}
    resultado = {'selecionados': [{'inicio': 20, 'fim': 40, 'avaliacao': 'revisar'}], 'janelas': []}

    def rodar(self, executar, resolver_video=None, fontes=('cdn', 'cdn')):
        def so_downloads(cmd, monitor=None, **kwargs):
            # O corte local do trecho exato (sem rede) não entra na contagem das tentativas.
            if 'ampliado_contexto' in cmd[cmd.index('-i') + 1]:
                return SimpleNamespace(returncode=0, stderr='')
            return executar(cmd, monitor=monitor, **kwargs)

        with tempfile.TemporaryDirectory() as pasta, \
                patch.object(context_pipeline, 'REPORT_DIR', Path(pasta) / 'relatorios'), \
                patch.object(context_pipeline, 'transcrever_completo', return_value=(self.dados, 'cache.json')), \
                patch.object(context_pipeline, 'analisar_contexto', return_value=self.resultado), \
                patch.object(context_pipeline, 'ESPERA_NOVA_TENTATIVA', 0), \
                patch.object(context_pipeline, 'executar_comando', side_effect=so_downloads) as comando:
            return context_pipeline.preparar_cortes_contextuais('entrada', *fontes, pasta, 1, Execucao(), 0, '',
                                                               resolver_video=resolver_video), comando

    def test_link_recusado_pede_links_novos_antes_de_tentar_de_novo(self):
        # Vídeo e áudio separados; o link do começo venceu e é recusado (403) na extração.
        links = iter([('audio-2', 'video-2')])
        chamadas = []

        def executar(cmd, monitor=None, **kwargs):
            chamadas.append(list(cmd))
            recusado = 'video-0' in cmd
            return SimpleNamespace(returncode=1 if recusado else 0, stderr='Server returned 403 Forbidden' if recusado else '')

        cortes, _ = self.rodar(executar, resolver_video=lambda: next(links), fontes=('audio-local', 'video-0'))
        self.assertEqual(len(chamadas), 2)
        self.assertIn('video-0', chamadas[0])
        self.assertIn('video-2', chamadas[1])
        self.assertIn('audio-2', chamadas[1])
        self.assertNotIn('video-0', chamadas[1])
        self.assertEqual(len(cortes), 1)

    def test_sem_links_novos_tenta_de_novo_com_os_atuais(self):
        # Ex.: o YouTube bloqueou a rede ("not a bot"): sem links novos, tenta com os que já tem.
        def resolver():
            from core.downloader import BloqueioYoutube
            raise BloqueioYoutube()

        chamadas = []

        def executar(cmd, monitor=None, **kwargs):
            chamadas.append(list(cmd))
            return SimpleNamespace(returncode=0 if len(chamadas) > 1 else 1, stderr='')

        cortes, _ = self.rodar(executar, resolver_video=resolver)
        self.assertEqual(chamadas[0], chamadas[1])
        self.assertEqual(len(cortes), 1)

    def test_extracao_parada_tenta_de_novo_o_mesmo_trecho(self):
        chamadas = []

        def executar(cmd, monitor=None, **kwargs):
            chamadas.append(list(cmd))
            if len(chamadas) == 1:
                # Primeira tentativa: o progresso nunca avança e o vigia encerra.
                with patch.object(context_pipeline.time, 'monotonic', return_value=10**9):
                    monitor(999)
            return SimpleNamespace(returncode=0, stderr='')

        cortes, _ = self.rodar(executar)
        self.assertEqual(len(chamadas), 2)
        self.assertEqual(chamadas[0], chamadas[1])
        self.assertEqual(len(cortes), 1)

    def test_erro_do_ffmpeg_tenta_de_novo_e_desiste_no_limite(self):
        chamadas = []

        def executar(cmd, monitor=None, **kwargs):
            chamadas.append(cmd)
            return SimpleNamespace(returncode=1, stderr='Connection reset')

        with self.assertRaises(context_pipeline.ErroFFmpeg):
            self.rodar(executar)
        self.assertEqual(len(chamadas), context_pipeline.TENTATIVAS_EXTRACAO)

    def test_trecho_sem_imagem_avisa_que_a_fonte_so_liberou_audio(self):
        def executar(cmd, monitor=None, **kwargs):
            return SimpleNamespace(returncode=0, stderr='')

        with patch.object(context_pipeline, 'tem_trilha', return_value=False):
            with self.assertRaises(ValueError) as erro:
                self.rodar(executar)
        self.assertIn('VPN', str(erro.exception))

    def test_avanco_normal_nao_interrompe(self):
        def executar(cmd, monitor=None, **kwargs):
            monitor(15)
            return SimpleNamespace(returncode=0, stderr='')

        _, comando = self.rodar(executar)
        # Um download só; a segunda chamada é o corte local do trecho exato.
        self.assertEqual(comando.call_count, 2)
        self.assertIn('ampliado_contexto', comando.call_args_list[1].args[0][4])


class SugestaoTests(unittest.TestCase):
    def janela(self, textos, duracao=8.):
        return [{"id": f"s{i:06d}", "start": i*10., "end": i*10.+duracao, "text": t} for i, t in enumerate(textos)]

    def centro(self, sugestao, janela):
        # A sugestão começa até 20 s antes do segmento mais marcante.
        return [s["id"] for s in janela if sugestao["inicio"] <= s["start"] and s["start"] - sugestao["inicio"] <= 20]

    def test_lista_antiga_de_mmorpg_nao_pesa_mais(self):
        janela = self.janela(["Usei uma skill, tomei stun e o chat pediu subs."] + ["Seguimos a conversa aqui com calma e sem nenhuma pressa."] * 8)
        sugestao = curation.sugestao_revisao(janela, 0, 200)
        self.assertEqual(sugestao["nota"], 0)
        self.assertEqual(sugestao["sinais"], [])

    def test_entonacao_e_repeticao_valem_em_qualquer_idioma(self):
        textos = ["We keep walking down the road."] * 5 + ["No no no, what was that?!"] + ["We keep walking down the road."] * 5
        janela = self.janela(textos)
        sugestao = curation.sugestao_revisao(janela, 0, 200)
        self.assertEqual(set(sugestao["sinais"]), {"exclamacao", "pergunta", "repeticao"})
        self.assertIn("s000005", self.centro(sugestao, janela))

    def test_termos_e_foco_do_criador_tem_prioridade(self):
        textos = ["Que susto, isso foi muito estranho!"] + ["Vamos lá, seguindo para o norte."] * 5 + ["A fuga da polícia começou agora."] + ["Vamos lá, seguindo para o norte."] * 5
        janela = self.janela(textos)
        sem_foco = curation.sugestao_revisao(janela, 0, 200)
        com_foco = curation.sugestao_revisao(janela, 0, 200, termos="", foco="fugas da polícia")
        self.assertEqual(sem_foco["sinais"], ["exclamacao"])
        self.assertEqual(com_foco["sinais"], ["foco"])
        por_termo = curation.sugestao_revisao(janela, 0, 200, termos="Polícia, viatura")
        self.assertEqual(por_termo["sinais"], ["termos"])
        self.assertIn("Sinais: termos que você informou.", por_termo["motivo"])

    def test_fala_acelerada_conta_como_sinal(self):
        janela = self.janela(["uma fala calma"] * 4 + ["agora ele fala tudo muito rápido sem parar nem respirar direito"] + ["uma fala calma"] * 4)
        sugestao = curation.sugestao_revisao(janela, 0, 200)
        self.assertEqual(sugestao["sinais"], ["fala_rapida"])

    def test_curadoria_repassa_termos_e_foco_a_sugestao(self):
        segs = [{"id": f"s{i:06d}", "start": i*10., "end": i*10.+9., "text": "Aqui segue a conversa."} for i in range(12)]
        segs[8]["text"] = "Aqui chega a viatura."
        with patch.object(curation.ollama, 'Client') as cliente:
            cliente.return_value.chat.return_value = resposta([])
            rel = curation.analisar_contexto({'duracao': 120, 'segmentos': segs}, 1, Execucao(), termos='viatura')
        escolhido = rel['selecionados'][0]
        self.assertEqual(escolhido['sinais'], ['termos'])
        self.assertLessEqual(escolhido['inicio'], 80)
        self.assertGreaterEqual(escolhido['fim'], 89)


if __name__ == '__main__':
    unittest.main()
