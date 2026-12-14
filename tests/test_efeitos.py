"""Efeitos da Revisão: velocidade, remover pedaço, zoom e tremor, com a legenda acompanhando o tempo."""
import shutil
import subprocess
import tempfile
from pathlib import Path
from unittest import TestCase, skipUnless
from unittest.mock import patch

from core import efeitos, review
from core.execution import Execucao
from core.textos import tr


def efeito(tipo, inicio, fim, **extra):
    return {'tipo': tipo, 'inicio': inicio, 'fim': fim, **extra}


class EfeitosTests(TestCase):
    def setUp(self):
        idioma = patch('core.interface.idioma', return_value='pt-BR')
        idioma.start()
        self.addCleanup(idioma.stop)

    def test_pedacos_com_velocidade_e_remocao(self):
        lista = [efeito('velocidade', 12, 16, fator=2.0), efeito('remover', 18, 19), efeito('zoom', 11, 13, intensidade='leve')]
        partes = efeitos.pedacos(lista, 10, 20)
        self.assertEqual([p[:3] for p in partes], [(10, 12, 1.0), (12, 16, 2.0), (16, 18, 1.0), (19, 20, 1.0)])
        self.assertAlmostEqual(efeitos.duracao_final(partes), 2 + 2 + 2 + 1)
        self.assertEqual([p[:3] for p in efeitos.pedacos([efeito('zoom', 11, 13, intensidade='leve')], 10, 20)], [(10, 20, 1.0)])

    def test_replay_congelar_e_rampa_viram_pedacos(self):
        lista = [efeito('replay', 12, 14, fator=0.5), efeito('congelar', 15, 15, segundos=1.0),
                 efeito('velocidade', 16, 19, fator=2.0, rampa=True)]
        partes = efeitos.pedacos(lista, 10, 20)
        self.assertEqual(partes[:5], [(10, 12, 1.0, 'normal', 0.0), (12, 14, 1.0, 'normal', 0.0), (12, 14, 0.5, 'replay', 0.0),
                                      (14, 15, 1.0, 'normal', 0.0), (15, 15, 1.0, 'congelado', 1.0)])
        # A rampa num bloco de 3 s: pontas de 1 s (quatro degraus de 0,25 s), o meio em 2x.
        rampa = [p for p in partes if 16 <= p.a < 19]
        self.assertEqual(len(rampa), 9)
        self.assertEqual([p.fator for p in rampa[:4]], sorted(p.fator for p in rampa[:4]))
        self.assertEqual(rampa[4][:3], (17.0, 18.0, 2.0))
        self.assertEqual([p.fator for p in rampa[5:]], [p.fator for p in reversed(rampa[:4])])
        self.assertEqual(partes[-1][:3], (19, 20, 1.0))
        # 2 + 2 + replay 4 (2 s em câmera lenta) + 1 + congelado 1 + 1 (15–16 s) + rampa (0,5 s de meio + pontas) + 1.
        pontas = sum((p.b - p.a) / p.fator for p in rampa[:4]) * 2
        self.assertAlmostEqual(efeitos.duracao_final(partes), 2 + 2 + 4 + 1 + 1 + 1 + pontas + 0.5 + 1, places=3)
        # O original anda só pelos pedaços normais: o replay e o congelado só empurram o que vem depois.
        self.assertEqual(efeitos.mapear(13, partes), 3)
        self.assertEqual(efeitos.mapear(14.5, partes), 4 + 4 + 0.5)
        self.assertEqual(efeitos.inseridos(partes), [(4, 8), (9, 10)])

    def test_legenda_some_no_replay_e_volta_depois(self):
        partes = efeitos.pedacos([efeito('replay', 12, 14, fator=1.0)], 10, 20)
        grupos = [{'palavras': [dict(start=13, end=13.5, word='antes'), dict(start=14.2, end=14.6, word='depois')]}]
        # A frase atravessa a repetição (4–6 s do corte final): vira duas, e nenhuma palavra cai no replay.
        self.assertEqual(efeitos.remapear_palavras(grupos, partes), [
            [{'start': 3.0, 'end': 3.5, 'word': 'antes'}], [{'start': 6.2, 'end': 6.6, 'word': 'depois'}]])

    def test_validar_os_efeitos_novos(self):
        casos = [
            ([efeito('congelar', 15, 15, segundos=7.0)], 'efeitos.invalido'),
            ([efeito('congelar', 20, 20, segundos=1.0)], 'efeitos.fora_do_corte'),
            ([efeito('replay', 12, 14, fator=2.0)], 'efeitos.invalido'),
            ([efeito('zoom', 12, 13, intensidade='leve', x=140)], 'efeitos.invalido'),
            ([efeito('velocidade', 12, 16, fator=2.0, rampa='sim')], 'efeitos.invalido'),
            ([efeito('velocidade', 12, 16, fator=2.0), efeito('congelar', 14, 14, segundos=1.0)], 'efeitos.sobrepostos'),
            ([efeito('replay', 12, 16), efeito('remover', 15, 17)], 'efeitos.sobrepostos'),
        ]
        for lista, chave in casos:
            with self.subTest(lista=lista), self.assertRaises(ValueError) as erro:
                efeitos.validar(lista, 10, 20)
            self.assertEqual(str(erro.exception), tr(chave))
        ok = efeitos.validar([efeito('congelar', 12, 12, segundos=2), efeito('velocidade', 12, 16, fator=2.0, rampa=True),
                              efeito('replay', 16, 18), efeito('zoom', 13, 14, intensidade='leve', x=0, y=50),
                              efeito('glitch', 17, 17.5)], 10, 20)
        self.assertEqual(ok[0], {'tipo': 'congelar', 'inicio': 12, 'fim': 12, 'segundos': 2.0})
        self.assertEqual(ok[1]['rampa'], True)
        self.assertEqual(next(e for e in ok if e['tipo'] == 'replay')['fator'], 1.0)
        self.assertEqual(next(e for e in ok if e['tipo'] == 'zoom'), efeito('zoom', 13, 14, intensidade='leve', x=0.0))
        # O congelar é um instante: encurtar o corte o mantém se ele ainda cair dentro, sem aparar a pausa.
        self.assertEqual(efeitos.ajustar([efeito('congelar', 12, 12, segundos=3.0)], 11, 13),
                         [efeito('congelar', 12, 12, segundos=3.0)])
        self.assertEqual(efeitos.ajustar([efeito('congelar', 12, 12, segundos=3.0)], 12.5, 13), [])

    def test_efeito_de_exatos_0_3_s_fica_apesar_do_arredondamento(self):
        # 10.6 - 10.3 dá 0.29999...: o bloco que parou no mínimo sumia do render sem aviso.
        pedaco = efeito('remover', 10.3, 10.6)
        self.assertEqual(efeitos.ajustar([pedaco], 0, 83.1), [pedaco])
        self.assertEqual(efeitos.validar([pedaco], 0, 83.1), [pedaco])
        self.assertTrue(efeitos.curto(0.2999) and not efeitos.curto(10.6 - 10.3))

    def test_recorte_com_congelado_e_zoom_num_ponto(self):
        partes = efeitos.pedacos([efeito('congelar', 12, 12, segundos=1.0)], 10, 14)
        recorte = efeitos.filtro_recorte(partes, '30')
        self.assertIn('[0:v]trim=start=12.000,setpts=PTS-STARTPTS,trim=end_frame=1,tpad=stop_mode=clone:stop_duration=1,'
                      'trim=duration=1,setpts=PTS-STARTPTS[v1]', recorte)
        self.assertIn('anullsrc=r=48000:cl=stereo,atrim=duration=1,aresample=48000', recorte)
        camera = efeitos.filtro_camera([efeito('zoom', 10, 11, intensidade='forte', x=0.0, y=100.0)], [(10, 14, 1.0)])
        self.assertIn("x='(in_w-1080)*(0.5+-0.5*between(t,0.000,1.000))'", camera)
        self.assertIn("y='(in_h-1920)*(0.5+0.5*between(t,0.000,1.000))'", camera)
        glitch = efeitos.filtro_transicoes([efeito('glitch', 11, 11.5)], [(10, 14, 1.0)])
        self.assertIn("chromashift=cbh=18:crh=-18:cbv=4:enable='between(t,1.000,1.500)*lt(mod(t-1.000,0.12),0.06)'", glitch)
        self.assertIn("noise=alls=28:allf=t:enable='between(t,1.000,1.500)'", glitch)

    def test_mapear_tempo_do_original_no_corte_final(self):
        partes = [(10, 12, 1.0), (12, 16, 2.0), (16, 18, 1.0), (19, 20, 1.0)]
        self.assertEqual(efeitos.mapear(11, partes), 1)
        self.assertEqual(efeitos.mapear(14, partes), 3)
        # Dentro do pedaço removido: o início vai para depois dele, o fim para antes.
        self.assertEqual(efeitos.mapear(18.5, partes, 'inicio'), 6)
        self.assertEqual(efeitos.mapear(18.5, partes, 'fim'), 6)
        self.assertIsNone(efeitos.mapear(21, partes, 'inicio'))
        self.assertEqual(efeitos.mapear(21, partes, 'fim'), 7)
        self.assertIsNone(efeitos.mapear(9, partes, 'fim'))

    def test_palavras_seguem_o_tempo_e_as_removidas_saem(self):
        partes = [(10, 12, 1.0), (12, 16, 2.0), (17, 20, 1.0)]
        grupos = [{'palavras': [dict(start=10.5, end=11, word='um'), dict(start=13, end=14, word='rápido'),
                                dict(start=16.2, end=16.8, word='cortada'), dict(start=17.5, end=18, word='volta')]}]
        self.assertEqual(efeitos.remapear_palavras(grupos, partes), [[
            {'start': 0.5, 'end': 1.0, 'word': 'um'}, {'start': 2.5, 'end': 3.0, 'word': 'rápido'},
            {'start': 4.5, 'end': 5.0, 'word': 'volta'}]])

    def test_validar_recusa_o_que_nao_serve(self):
        casos = [
            ([efeito('velocidade', 11, 14, fator=7.0)], 'efeitos.invalido'),
            ([efeito('zoom', 11, 14, intensidade='enorme')], 'efeitos.invalido'),
            ([efeito('girar', 11, 14)], 'efeitos.invalido'),
            ([efeito('zoom', 11, 11.1, intensidade='leve')], 'efeitos.curto'),
            ([efeito('remover', 5, 12)], 'efeitos.fora_do_corte'),
            ([efeito('velocidade', 11, 15, fator=2.0), efeito('remover', 14, 16)], 'efeitos.sobrepostos'),
            ([efeito('remover', 10, 19.5)], 'efeitos.sem_sobra'),
        ]
        for lista, chave in casos:
            with self.subTest(chave=chave), self.assertRaises(ValueError) as erro:
                efeitos.validar(lista, 10, 20)
            self.assertEqual(str(erro.exception), tr(chave, minimo='0,3', maximo=efeitos.MAXIMO))
        # Zoom e tremor podem cair sobre trechos com velocidade; a lista volta em ordem.
        ok = efeitos.validar([efeito('tremor', 15, 16, intensidade='forte'), efeito('velocidade', 11, 15, fator=2.0),
                              efeito('zoom', 12, 13, intensidade='medio')], 10, 20)
        self.assertEqual([e['tipo'] for e in ok], ['velocidade', 'zoom', 'tremor'])

    def test_corte_encurtado_apara_os_efeitos_salvos(self):
        lista = [efeito('zoom', 8, 12, intensidade='leve'), efeito('remover', 18, 25), efeito('tremor', 5, 9.9, intensidade='leve')]
        self.assertEqual(efeitos.ajustar(lista, 10, 20), [efeito('zoom', 10, 12, intensidade='leve'), efeito('remover', 18, 20)])

    def test_filtros_de_recorte_e_camera(self):
        partes = [(10, 12, 1.0), (12, 16, 2.0), (17, 20, 1.0)]
        recorte = efeitos.filtro_recorte(partes, '30')
        self.assertIn('[0:v]trim=12.000:16.000,setpts=(PTS-STARTPTS)/2[v1]', recorte)
        self.assertIn('atempo=2', recorte)
        self.assertNotIn('atempo=1', recorte)
        self.assertTrue(recorte.endswith('concat=n=3:v=1:a=1[vc][a];[vc]fps=30[v]'))
        self.assertEqual(efeitos.filtro_camera([], partes), '')
        camera = efeitos.filtro_camera([efeito('zoom', 13, 14, intensidade='forte'), efeito('tremor', 18, 19, intensidade='leve')], partes)
        self.assertIn('between(t,2.500,3.000)', camera)   # 13-14 s, dentro do trecho em 2x que começa aos 12 s
        self.assertIn('between(t,5.000,6.000)', camera)   # 18-19 s, depois de 1 s removido
        self.assertTrue(camera.startswith(",scale=w='") and ',crop=1080:1920:' in camera)

    def test_transicoes_no_tempo_do_corte_final(self):
        partes = [(10, 20, 1.0)]
        self.assertEqual(efeitos.filtro_transicoes([efeito('zoom', 11, 12, intensidade='leve')], partes), '')
        flash = efeitos.filtro_transicoes([efeito('flash', 13, 13.5)], partes)
        self.assertIn("brightness='0+min(clip((t-3.000)/0.100,0,1),clip((3.500-t)/0.400,0,1))'", flash)
        self.assertIn("saturation='max(0,1-min(", flash)
        # Escurecer: no começo sai do preto, no fim vai para o preto, no meio pisca.
        entrada = efeitos.filtro_transicoes([efeito('escurecer', 10, 11)], partes)
        self.assertIn("brightness='0-clip((1.000-t)/1.000,0,1)'", entrada)
        saida = efeitos.filtro_transicoes([efeito('escurecer', 19, 20)], partes)
        self.assertIn("brightness='0-clip((t-9.000)/1.000,0,1)'", saida)
        meio = efeitos.filtro_transicoes([efeito('escurecer', 14, 15)], partes)
        self.assertIn("brightness='0-min(clip((t-4.000)/0.500,0,1),clip((5.000-t)/0.500,0,1))'", meio)
        desfoque = efeitos.filtro_transicoes([efeito('desfoque', 12, 13)], partes)
        self.assertEqual(desfoque, ",boxblur=5:enable='between(t,2.000,3.000)',boxblur=8:enable='between(t,2.200,2.800)'"
                                   ",boxblur=12:enable='between(t,2.350,2.650)'")
        self.assertEqual([e['tipo'] for e in efeitos.validar([efeito('desfoque', 12, 13), efeito('flash', 11, 11.4)], 10, 20)],
                         ['flash', 'desfoque'])

    def test_picos_do_audio(self):
        from array import array

        class R:
            returncode = 0
            stdout = array('h', [0] * 400 + [100, -200] * 200 + [50] * 400).tobytes() + b'\x01'
        self.assertEqual(efeitos.picos_do_audio('x', lambda *_a, **_k: R()), [0.0, 1.0, 0.25])

        class Falha:
            returncode = 1
            stdout = b''
        self.assertEqual(efeitos.picos_do_audio('x', lambda *_a, **_k: Falha()), [])

    def test_taxa_de_quadros(self):
        class R:
            def __init__(self, saida):
                self.stdout = saida
        self.assertEqual(efeitos.taxa_de_quadros('x', lambda _c: R('30000/1001\n')), '30000/1001')
        self.assertEqual(efeitos.taxa_de_quadros('x', lambda _c: R('0/0\n')), '30')
        self.assertEqual(efeitos.taxa_de_quadros('x', lambda _c: R('')), '30')


@skipUnless(shutil.which('ffmpeg'), 'FFmpeg ausente')
class EfeitosRenderRealTests(TestCase):
    def test_aplicar_com_efeitos_muda_a_duracao_e_guarda_a_lista(self):
        with tempfile.TemporaryDirectory() as pasta:
            raiz = Path(pasta)
            fonte = raiz/'fonte.mp4'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=40',
                            '-f', 'lavfi', '-i', 'sine=frequency=440:duration=40', '-c:v', 'libx264', '-preset', 'ultrafast',
                            '-c:a', 'aac', '-shortest', str(fonte)], check=True, capture_output=True, timeout=60)
            ampliado = raiz/'ampliado.mp4'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(fonte), '-t', '35', '-c', 'copy', str(ampliado)],
                           check=True, capture_output=True, timeout=30)
            palavras = [dict(start=10.2, end=11, word='Centro.'), dict(start=17.2, end=17.8, word='Some.'),
                        dict(start=19, end=19.6, word='Fim.')]
            origem = dict(inicio=10., fim=20., a=0., b=35., ampliado=str(ampliado), duracao=40.,
                          transcricao={'palavras': palavras}, termos='', idioma='pt')
            corte = dict(trecho_path=str(fonte), duracao=10., palavras=[], reserva_origem=origem)
            finais = raiz/'finais'
            finais.mkdir()
            with patch.object(review, 'ROOT', raiz/'bases'), patch.object(review, 'PASTA_DESTINO', str(finais)), \
                    patch.object(review, 'config_legenda', return_value=dict(estilo_legenda='classico', posicao_legenda='embaixo')):
                identificador = review.guardar(corte, 'corte.mp4', {}, None, 640, 360, 'sessao', execucao=Execucao())
                dados = review.carregar(identificador)
                legendas = [{k: g[k] for k in ('start', 'end', 'text')} for g in dados['legendas']]
                lista = [efeito('velocidade', 11, 15, fator=2.0), efeito('remover', 17, 18),
                         efeito('zoom', 12, 13, intensidade='forte'), efeito('tremor', 18.5, 19.5, intensidade='forte'),
                         efeito('escurecer', 10, 10.6), efeito('flash', 16, 16.4), efeito('desfoque', 15.2, 15.8)]
                review.aplicar(identificador, legendas, 0, efeitos=lista)
                probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=width,height',
                                        '-of', 'default=noprint_wrappers=1:nokey=1', str(finais/'corte.mp4')],
                                       capture_output=True, text=True, check=True, timeout=20).stdout.split()
                # 10-11 normal (1) + 11-15 em 2x (2) + 15-17 (2) + 17-18 removido + 18-20 (2) = 7 s.
                self.assertAlmostEqual(float(probe[-1]), 7, delta=.2)
                self.assertIn('1080', probe)
                salvo = review.carregar(identificador)
                self.assertEqual([e['tipo'] for e in salvo['efeitos']],
                                 ['escurecer', 'velocidade', 'zoom', 'desfoque', 'flash', 'remover', 'tremor'])
                # O primeiro quadro sai do preto (escurecer no começo do corte).
                quadro = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(finais/'corte.mp4'), '-frames:v', '1',
                                         '-vf', 'scale=8:8,format=gray', '-f', 'rawvideo', '-'],
                                        capture_output=True, check=True, timeout=20).stdout
                self.assertLess(max(quadro), 40)
                # A onda do áudio do original: 20 picos por segundo, guardada na base e reaproveitada.
                onda = review.onda(identificador)
                self.assertAlmostEqual(len(onda['picos']) / onda['por_segundo'], 35, delta=.5)
                self.assertTrue((review.pasta(identificador)/'onda.json').exists())
                with patch.object(efeitos, 'picos_do_audio') as recalcular:
                    self.assertEqual(review.onda(identificador)['picos'], onda['picos'])
                recalcular.assert_not_called()
                # Aplicar de novo sem mandar efeitos (só a legenda): a lista salva continua valendo.
                review.aplicar(identificador, legendas, 1)
                self.assertEqual(len(review.carregar(identificador)['efeitos']), 7)
                # Corte encurtado para 10–14 s: o render usa só o que cabe (1 s + 3 s em 2x = 2,5 s), e a lista
                # guardada fica inteira, para os efeitos voltarem se o corte aumentar de novo.
                review.aplicar(identificador, legendas, 2, inicio=10., fim=14.)
                probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                        '-of', 'default=noprint_wrappers=1:nokey=1', str(finais/'corte.mp4')],
                                       capture_output=True, text=True, check=True, timeout=20).stdout
                self.assertAlmostEqual(float(probe), 2.5, delta=.2)
                self.assertEqual(len(review.carregar(identificador)['efeitos']), 7)
                # Tirar todos os efeitos devolve o corte inteiro.
                review.aplicar(identificador, legendas, 3, inicio=10., fim=20., efeitos=[])
                probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                        '-of', 'default=noprint_wrappers=1:nokey=1', str(finais/'corte.mp4')],
                                       capture_output=True, text=True, check=True, timeout=20).stdout
                self.assertAlmostEqual(float(probe), 10, delta=.2)

    def test_replay_congelar_rampa_glitch_e_zoom_num_ponto_no_render(self):
        with tempfile.TemporaryDirectory() as pasta:
            raiz = Path(pasta)
            fonte = raiz/'fonte.mp4'
            # Relógio na imagem (testsrc2) e um tom contínuo: dá para conferir a pausa e o silêncio.
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=640x360:r=30:d=30',
                            '-f', 'lavfi', '-i', 'sine=frequency=440:duration=30', '-c:v', 'libx264', '-preset', 'ultrafast',
                            '-c:a', 'aac', '-shortest', str(fonte)], check=True, capture_output=True, timeout=60)
            palavras = [dict(start=12.2, end=12.8, word='Antes.'), dict(start=14.2, end=14.8, word='Depois.')]
            origem = dict(inicio=10., fim=20., a=0., b=30., ampliado=str(fonte), duracao=30.,
                          transcricao={'palavras': palavras}, termos='', idioma='pt')
            corte = dict(trecho_path=str(fonte), duracao=10., palavras=[], reserva_origem=origem)
            finais = raiz/'finais'
            finais.mkdir()
            with patch.object(review, 'ROOT', raiz/'bases'), patch.object(review, 'PASTA_DESTINO', str(finais)), \
                    patch.object(review, 'config_legenda', return_value=dict(estilo_legenda='classico', posicao_legenda='embaixo')):
                identificador = review.guardar(corte, 'corte.mp4', {}, None, 640, 360, 'sessao', execucao=Execucao())
                dados = review.carregar(identificador)
                legendas = [{k: g[k] for k in ('start', 'end', 'text')} for g in dados['legendas']]
                lista = [efeito('replay', 12, 14, fator=0.5), efeito('congelar', 15, 15, segundos=1.0),
                         efeito('velocidade', 16, 19, fator=2.0, rampa=True), efeito('glitch', 11, 11.5),
                         efeito('zoom', 10.5, 11.5, intensidade='forte', x=0, y=100)]
                review.aplicar(identificador, legendas, 0, efeitos=lista)
                esperado = efeitos.duracao_final(efeitos.pedacos(efeitos.validar(lista, 10, 20), 10, 20))
                saida = finais/'corte.mp4'
                probe = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                        '-of', 'default=noprint_wrappers=1:nokey=1', str(saida)],
                                       capture_output=True, text=True, check=True, timeout=20).stdout
                self.assertAlmostEqual(float(probe), esperado, delta=.25)
                # Congelado: no corte final, de 9 a 10 s (2 + 2 + replay 4 + 1). Dois quadros iguais lá dentro.
                quadros = [subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', str(saida), '-frames:v', '1',
                                           '-vf', 'scale=32:56,format=gray', '-f', 'rawvideo', '-'],
                                          capture_output=True, check=True, timeout=20).stdout for t in (9.2, 9.8, 10.6)]
                diferenca = lambda x, y: sum(abs(p - q) for p, q in zip(x, y, strict=True)) / len(x)  # noqa: E731
                # Só o ruído da compressão entre os dois da pausa; depois dela o vídeo volta a andar.
                self.assertLess(diferenca(quadros[0], quadros[1]), 1)
                self.assertGreater(diferenca(quadros[1], quadros[2]), 5)
                # E sem som durante a pausa, com som antes dela.
                def volume(de):
                    medida = subprocess.run(['ffmpeg', '-v', 'info', '-ss', str(de), '-t', '0.5', '-i', str(saida), '-af',
                                             'volumedetect', '-f', 'null', '-'], capture_output=True, text=True, timeout=20).stderr
                    return float(medida.split('max_volume:')[1].split('dB')[0])
                self.assertLess(volume(9.2), -60)
                self.assertGreater(volume(8.2), -30)
                self.assertEqual([e['tipo'] for e in review.carregar(identificador)['efeitos']],
                                 ['zoom', 'glitch', 'replay', 'congelar', 'velocidade'])


class EfeitosApiTests(TestCase):
    def test_efeito_invalido_volta_na_hora_sem_render(self):
        from fastapi import FastAPI
        from fastapi.testclient import TestClient
        from api import review as api_review
        app = FastAPI()
        app.include_router(api_review.router, prefix='/api')
        base = {'duracao': 30.0, 'inicio_corte': 10.0, 'fim_corte': 20.0, 'efeitos': []}
        with patch.object(api_review, 'dados', return_value=base), \
                patch.object(api_review, 'reservar_manutencao') as reservar, patch('core.interface.idioma', return_value='pt-BR'):
            resposta = TestClient(app).post('/api/revisao/clips/' + 'a' * 32, json={
                'revisao': 0, 'legendas': [], 'efeitos': [efeito('remover', 10, 19.8)]})
            # A frase esperada no mesmo idioma da resposta, qualquer que seja o da pasta de dados da máquina.
            esperado = tr('efeitos.sem_sobra')
        self.assertEqual(resposta.status_code, 422)
        self.assertEqual(resposta.json()['detail'], esperado)
        reservar.assert_not_called()
