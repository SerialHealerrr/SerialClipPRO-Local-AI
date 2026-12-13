import json
import os
import tempfile
import unittest
from unittest.mock import MagicMock, patch

import httpx
import ollama
from fastapi import FastAPI
from fastapi.testclient import TestClient

from api import publicacao as api_publicacao
from api.origem import SoDaInterface
from core import publicacao
from core.erros import ErroEsperado
from core.textos import tr

NOME = 'corte_20261212_120000_abcd1234_1.mp4'
FALA = 'Olha isso aqui, eu nunca vi um boss cair tão rápido na vida, chat'


def resposta_ollama(**campos):
    dados = {'titulo': 'O boss caiu em 10 segundos', 'descricao': 'Na raid, o grupo derruba o boss antes da segunda fase.',
             'hashtags': ['#NewWorld', 'raid', 'New World', 'newworld', 'pvp!']}
    dados.update(campos)
    return {'message': {'content': json.dumps(dados)}}


class TextoPublicacaoTests(unittest.TestCase):
    """Texto da publicação: sugerido pelo Ollama só sob demanda, salvo ao lado do corte, editável."""

    def setUp(self):
        self.pasta = tempfile.TemporaryDirectory()
        self.addCleanup(self.pasta.cleanup)
        pasta = patch('core.publicacao.PASTA_DESTINO', self.pasta.name)
        pasta.start()
        self.addCleanup(pasta.stop)
        with open(os.path.join(self.pasta.name, NOME), 'wb') as arquivo:
            arquivo.write(b'mp4')
        estado = patch.dict('core.publicacao.estado_pipeline', {'executando': False})
        estado.start()
        self.addCleanup(estado.stop)
        app = FastAPI()
        app.add_middleware(SoDaInterface)
        app.include_router(api_publicacao.router, prefix='/api')
        self.client = TestClient(app)

    def cliente_ollama(self, **resposta):
        cliente = MagicMock()
        cliente.__enter__.return_value = cliente
        if 'erro' in resposta:
            cliente.chat.side_effect = resposta['erro']
        else:
            cliente.chat.return_value = resposta_ollama(**resposta)
        return patch('core.publicacao.ollama.Client', return_value=cliente), cliente

    def test_hashtags_sem_simbolos_espacos_nem_repetidas(self):
        self.assertEqual(publicacao.limpar_hashtags(['#NewWorld', 'raid', 'New World', 'newworld', 'pvp!', '', '###', '_gaming_', '__']),
                         ['NewWorld', 'raid', 'pvp', 'gaming'])
        self.assertEqual(len(publicacao.limpar_hashtags([f'tag{i}' for i in range(20)])), publicacao.LIMITE_HASHTAGS)

    def test_sem_texto_salvo_os_campos_vem_vazios(self):
        resposta = self.client.get('/api/publicacao', params={'nome': NOME})
        self.assertEqual(resposta.json(), {'titulo': '', 'descricao': '', 'hashtags': []})

    def test_salvar_e_ler_de_novo(self):
        resposta = self.client.post('/api/publicacao/salvar', json={
            'nome': NOME, 'titulo': '  Meu   título ', 'descricao': 'Descrição.\n', 'hashtags': ['#a', 'b c']})
        self.assertEqual(resposta.status_code, 200)
        esperado = {'titulo': 'Meu título', 'descricao': 'Descrição.', 'hashtags': ['a', 'bc']}
        self.assertEqual(resposta.json(), esperado)
        self.assertEqual(self.client.get('/api/publicacao', params={'nome': NOME}).json(), esperado)
        self.assertTrue(os.path.isfile(os.path.join(self.pasta.name, NOME + '.publicacao.json')))

    def test_nome_fora_da_pasta_de_cortes_e_recusado(self):
        for nome in ('../fora.mp4', 'pasta/corte.mp4', 'corte.txt'):
            resposta = self.client.post('/api/publicacao/salvar', json={'nome': nome, 'titulo': 'x'})
            self.assertEqual(resposta.status_code, 400, nome)
        self.assertEqual(self.client.get('/api/publicacao', params={'nome': '..\\fora.mp4'}).status_code, 400)

    def test_corte_inexistente_nao_ganha_texto(self):
        resposta = self.client.post('/api/publicacao/salvar', json={'nome': 'corte_outro_1.mp4', 'titulo': 'x'})
        self.assertEqual(resposta.status_code, 400)

    def test_pedido_de_outro_site_e_recusado(self):
        resposta = self.client.post('/api/publicacao/salvar', json={'nome': NOME, 'titulo': 'x'},
                                    headers={'Origin': 'https://site-qualquer.example'})
        self.assertEqual(resposta.status_code, 403)

    def test_sugerir_usa_a_fala_do_corte_e_salva(self):
        cliente_patch, cliente = self.cliente_ollama()
        with cliente_patch, patch('core.publicacao.fala_do_corte', return_value=(FALA, 'Título no vídeo')):
            resposta = self.client.post('/api/publicacao/sugerir', json={'nome': NOME, 'termos': 'New World, raid'})
        self.assertEqual(resposta.status_code, 200)
        self.assertEqual(resposta.json()['hashtags'], ['NewWorld', 'raid', 'pvp'])
        mensagem = json.loads(cliente.chat.call_args.kwargs['messages'][1]['content'])
        self.assertEqual(mensagem, {'fala_do_corte': FALA, 'titulo_no_video': 'Título no vídeo', 'termos_do_criador': 'New World, raid'})
        self.assertEqual(publicacao.ler(NOME)['titulo'], 'O boss caiu em 10 segundos')

    def test_sem_fala_nao_chama_o_ollama(self):
        cliente_patch, cliente = self.cliente_ollama()
        with cliente_patch, patch('core.publicacao.fala_do_corte', return_value=('ah', '')):
            resposta = self.client.post('/api/publicacao/sugerir', json={'nome': NOME})
        self.assertEqual(resposta.status_code, 409)
        self.assertEqual(resposta.json()['detail'], tr('publicacao.sem_fala'))
        cliente.chat.assert_not_called()

    def test_com_a_geracao_rodando_espera(self):
        cliente_patch, cliente = self.cliente_ollama()
        with cliente_patch, patch.dict('core.publicacao.estado_pipeline', {'executando': True}), \
                patch('core.publicacao.fala_do_corte', return_value=(FALA, '')):
            resposta = self.client.post('/api/publicacao/sugerir', json={'nome': NOME})
        self.assertEqual(resposta.status_code, 409)
        cliente.chat.assert_not_called()

    def test_falhas_do_ollama_viram_frase_e_nao_apagam_o_texto(self):
        publicacao.salvar(NOME, {'titulo': 'Meu texto', 'descricao': '', 'hashtags': []})
        for erro in (httpx.ConnectError('recusada'), ConnectionError('fora'), httpx.ReadTimeout('demorou'),
                     ollama.ResponseError('quebrou', 500)):
            cliente_patch, _ = self.cliente_ollama(erro=erro)
            with cliente_patch, patch('core.publicacao.fala_do_corte', return_value=(FALA, '')):
                resposta = self.client.post('/api/publicacao/sugerir', json={'nome': NOME})
            self.assertEqual(resposta.status_code, 409, erro)
        cliente_patch, _ = self.cliente_ollama(titulo='')
        with cliente_patch, patch('core.publicacao.fala_do_corte', return_value=(FALA, '')):
            self.assertEqual(self.client.post('/api/publicacao/sugerir', json={'nome': NOME}).status_code, 409)
        self.assertEqual(publicacao.ler(NOME)['titulo'], 'Meu texto')

    def test_corte_sem_base_da_revisao(self):
        with patch('core.review.listar', return_value=[]):
            with self.assertRaises(ErroEsperado):
                publicacao.fala_do_corte(NOME)

    def test_fala_so_dentro_dos_limites_do_corte(self):
        dados = {'inicio_corte': 4.0, 'fim_corte': 10.0, 'titulo': 'T', 'legendas': [
            {'start': 0.5, 'end': 3.5, 'text': 'margem antes'}, {'start': 4.2, 'end': 6.0, 'text': 'primeira'},
            {'start': 8.0, 'end': 10.5, 'text': ' segunda '}, {'start': 10.2, 'end': 12.0, 'text': 'margem depois'}]}
        with patch('core.review.listar', return_value=[{'nome': NOME, 'id': 'abc'}]), patch('core.review.carregar', return_value=dados):
            self.assertEqual(publicacao.fala_do_corte(NOME), ('primeira segunda', 'T'))

    def test_pedaco_removido_na_aba_efeitos_sai_da_fala(self):
        palavras = [{'start': 4.2, 'end': 4.8, 'word': 'isso'}, {'start': 5.0, 'end': 5.6, 'word': 'palavrão'},
                    {'start': 5.8, 'end': 6.4, 'word': 'aqui'}]
        dados = {'inicio_corte': 4.0, 'fim_corte': 10.0, 'titulo': '', 'efeitos': [
            {'tipo': 'remover', 'inicio': 4.9, 'fim': 5.7}, {'tipo': 'zoom', 'inicio': 4.0, 'fim': 9.0, 'intensidade': 'leve'}],
            'legendas': [{'start': 4.2, 'end': 6.4, 'text': 'isso palavrão aqui', 'palavras': palavras}]}
        with patch('core.review.listar', return_value=[{'nome': NOME, 'id': 'abc'}]), patch('core.review.carregar', return_value=dados):
            self.assertEqual(publicacao.fala_do_corte(NOME), ('isso aqui', ''))

    def test_excluir_o_corte_leva_o_texto_junto(self):
        publicacao.salvar(NOME, {'titulo': 'x', 'descricao': '', 'hashtags': []})
        publicacao.remover(NOME)
        publicacao.remover(NOME)
        self.assertIsNone(publicacao.ler(NOME))


if __name__ == '__main__':
    unittest.main()
