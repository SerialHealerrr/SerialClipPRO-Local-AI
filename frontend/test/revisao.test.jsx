// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { ReviewTab } from '../src/components/tabs/ReviewTab';
import { renderizar, simularNavegador } from './telas';

// Revisão de Cortes: abrir um corte, corrigir legendas, limites e enquadramento, e reaplicar.

const CLIPS = [
  { nome: 'corte_20261207_101500_ab12_1.mp4', id: 'c1', efeitos: 2, origens: ['salvo', 'exportado'] },
  { nome: 'corte_20261207_101500_ab12_2.mp4', id: null, origens: ['salvo'] },
  { nome: 'corte_20261201_090000_cd34_5.mp4', id: 'c5', origens: ['exportado'] },
];
const CORTE = {
  id: 'c1', revisao: 3, duracao: 60, inicio_corte: 15, fim_corte: 45, inicio_inicial: 15, fim_inicial: 45,
  config: { modo_estudio_ativo: false, layout_estudio: 'webcam', foco_conteudo: 50 },
  legendas: [{ start: 15, end: 17.5, text: 'Olha isso' }, { start: 17.5, end: 20, text: 'que jogada' }],
};
const MARCA = { fonte_legenda: 'anton', estilo_legenda: 'destaque', cor_legenda: 'amarelo', tamanho_legenda: 110,
  posicao_legenda: 'embaixo' };

function backend({ status = { executando: false }, marca = MARCA, corte = CORTE } = {}) {
  const aplicados = [];
  const fetch = vi.fn(async (url, opcoes = {}) => {
    const caminho = String(url).replace(/^\/api/, '').split('?')[0];
    const responder = (corpo, ok = true) => ({ ok, status: ok ? 200 : 404, statusText: '', json: async () => corpo });
    if (caminho === '/revisao/clips') return responder(CLIPS);
    if (caminho === '/revisao/status') return responder(typeof status === 'function' ? status() : status);
    if (caminho === '/revisao/clips/c1' && opcoes.method === 'POST') { aplicados.push(JSON.parse(opcoes.body)); return responder({}); }
    if (caminho === '/revisao/clips/c1/onda') return responder({ por_segundo: 20, picos: Array.from({ length: 1200 }, (_, i) => (i % 20) / 20) });
    if (caminho === '/revisao/clips/c1') return responder(structuredClone(corte));
    if (caminho === '/marca') return responder(marca);
    return responder({}, false);
  });
  vi.stubGlobal('fetch', fetch);
  return { fetch, aplicados };
}

beforeEach(() => simularNavegador());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function abrirCorte1(opcoes) {
  renderizar(<ReviewTab />, opcoes);
  fireEvent.click(await screen.findByRole('button', { name: 'Revisar corte de corte_20261207_101500_ab12_1.mp4' }));
  return screen.findByRole('dialog');
}

// A Edição de Cortes: o mesmo corte, só com os efeitos.
async function editarCorte1(opcoes) {
  renderizar(<ReviewTab modo="edicao" />, opcoes);
  fireEvent.click(await screen.findByRole('button', { name: 'Editar corte de corte_20261207_101500_ab12_1.mp4' }));
  const janela = await screen.findByRole('dialog');
  return { janela, painel: within(within(janela).getByRole('region', { name: 'Efeitos' })) };
}

describe('Revisão de Cortes: lista', () => {
  it('mostra os salvos e, no filtro, só os que estão apenas em Exportados', async () => {
    backend();
    renderizar(<ReviewTab />);
    expect(await screen.findByText('Corte #1')).toBeTruthy();
    expect(screen.getByText('Corte #2')).toBeTruthy();
    expect(screen.queryByText('Corte #5')).toBeNull();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'exportados' } });
    expect(screen.getByText('Corte #5')).toBeTruthy();
    expect(screen.queryByText('Corte #1')).toBeNull();
  });

  it('um corte sem base de revisão não pode ser aberto', async () => {
    backend();
    renderizar(<ReviewTab />);
    const semBase = await screen.findByRole('button', { name: 'Base indisponível' });
    expect(semBase.disabled).toBe(true);
  });

  it('enquanto uma revisão renderiza, avisa e trava os cortes', async () => {
    backend({ status: { executando: true } });
    renderizar(<ReviewTab />);
    expect(await screen.findByText('Renderização da revisão em andamento…')).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Revisar corte de corte_20261207_101500_ab12_1.mp4' }).disabled).toBe(true));
  });

  it('o corte que está sendo refeito ganha a borda animada e o aviso; os outros não', async () => {
    let executando = true;
    backend({ status: () => ({ executando, id: executando ? 'c1' : undefined }) });
    renderizar(<ReviewTab />);
    const card = id => screen.getByRole('button', { name: `Revisar corte de ${id}` }).closest('article');
    await waitFor(() => expect(card('corte_20261207_101500_ab12_1.mp4').className).toContain('corte-renderizando'));
    expect(within(card('corte_20261207_101500_ab12_1.mp4')).getByText('Aplicando as alterações neste corte…')).toBeTruthy();
    expect(card('corte_20261207_101500_ab12_2.mp4').className).not.toContain('corte-renderizando');
    executando = false;
    await waitFor(() => expect(card('corte_20261207_101500_ab12_1.mp4').className).not.toContain('corte-renderizando'), { timeout: 4000 });
    expect(screen.queryByText('Aplicando as alterações neste corte…')).toBeNull();
  });
});

describe('Revisão e Edição: cards e pedidos da galeria', () => {
  it('o card de um corte com efeitos mostra quantos ele tem', async () => {
    backend();
    renderizar(<ReviewTab modo="edicao" />);
    expect(await screen.findByText('2 efeito(s)')).toBeTruthy();
    expect(screen.getAllByText(/efeito\(s\)/)).toHaveLength(1);
  });

  it('Editar na galeria abre a Edição já com o corte', async () => {
    backend();
    renderizar(<ReviewTab modo="edicao" abrirCorte={{ nome: 'corte_20261207_101500_ab12_1.mp4', pagina: 'edicao', vez: 1 }} />);
    const janela = await screen.findByRole('dialog');
    expect(await within(janela).findByRole('heading', { name: 'Editar Corte' })).toBeTruthy();
  });

  it('um pedido feito para a outra página não abre nada', async () => {
    backend();
    renderizar(<ReviewTab abrirCorte={{ nome: 'corte_20261207_101500_ab12_1.mp4', pagina: 'edicao', vez: 1 }} />);
    expect(await screen.findByText('Corte #1')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /Corte$/ })).toBeNull();
  });

  it('pedir um corte sem base de revisão explica por que não abre', async () => {
    backend();
    renderizar(<ReviewTab abrirCorte={{ nome: 'corte_20261207_101500_ab12_2.mp4', pagina: 'revisao', vez: 1 }} />);
    expect(await screen.findByText(/foi feito antes da revisão existir/)).toBeTruthy();
  });
});

describe('Revisão de Cortes: edição', () => {
  it('abre o corte com as legendas e a aparência atual da Marca', async () => {
    backend();
    const janela = await abrirCorte1();
    expect(within(janela).getByRole('textbox', { name: 'Texto da legenda 1' }).value).toBe('Olha isso');
    expect(within(janela).getByRole('textbox', { name: 'Texto da legenda 2' }).value).toBe('que jogada');
    expect(await within(janela).findByText(/Fonte: Anton/)).toBeTruthy();
  });

  it('com a legenda desligada na Marca, avisa que o corte refeito sai sem legenda', async () => {
    backend({ marca: { ...MARCA, mostrar_legenda: false } });
    const janela = await abrirCorte1();
    expect(await within(janela).findByText('Legenda desligada na Marca do Canal: o corte refeito sai sem legenda.')).toBeTruthy();
    expect(within(janela).queryByText(/Fonte: Anton/)).toBeNull();
  });

  it('corrigir, excluir e adicionar legendas; Aplicar envia o que ficou', async () => {
    const { aplicados } = backend();
    const ask = vi.fn(async () => true);
    const janela = await abrirCorte1({ ask });
    fireEvent.change(within(janela).getByRole('textbox', { name: 'Texto da legenda 1' }), { target: { value: 'Olha\nisso aqui' } });
    fireEvent.click(within(janela).getAllByRole('button', { name: 'Excluir' })[1]);
    fireEvent.click(within(janela).getByRole('button', { name: /Adicionar legenda no tempo atual/ }));
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Correções' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(ask.mock.calls[0][0]).toContain('Intervalo: 15,00–45,00 s · Duração: 30,00 s');
    expect(ask.mock.calls[0][0]).toContain('Fonte: Anton');
    // A quebra de linha vira espaço; a nova legenda entra no tempo atual, em ordem.
    expect(aplicados[0].legendas.map(l => l.text)).toEqual(['Olha isso aqui', 'Nova legenda']);
    expect(aplicados[0]).toMatchObject({ revisao: 3, inicio: 15, fim: 45 });
    expect(aplicados[0].enquadramento).toBeUndefined();
    expect(await screen.findByText(/Revisão iniciada/)).toBeTruthy();
  });

  it('a prévia vertical é o único player: a barra dela posiciona o vídeo e as legendas usam esse tempo', async () => {
    const { aplicados } = backend();
    const janela = await abrirCorte1({ ask: vi.fn(async () => true) });
    // Na etapa Texto há um player só; os outros vídeos da prévia são espelhos da montagem, que o seguem.
    const etapaTexto = janela.querySelector('#etapa-texto');
    expect(etapaTexto.querySelectorAll('video:not([data-espelho])')).toHaveLength(1);
    const video = etapaTexto.querySelector('video:not([data-espelho])');
    video.pause = vi.fn();
    fireEvent.change(within(janela).getByRole('slider', { name: 'Posição no vídeo' }), { target: { value: '16.25' } });
    expect(video.currentTime).toBeCloseTo(16.25);
    fireEvent.click(within(janela).getAllByRole('button', { name: 'Fim na posição atual' })[0]);
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Correções' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0].legendas[0]).toMatchObject({ start: 15, end: 16.25 });
  });

  it('a prévia monta o corte com o enquadramento: preencher, vídeo inteiro ou webcam e conteúdo', async () => {
    const montagem = async (config) => {
      backend({ corte: { ...CORTE, config: { ...CORTE.config, ...config } } });
      const janela = await abrirCorte1();
      const tela = within(janela.querySelector('[data-testid="previa-corte"]'));
      const resultado = ['montagem-preencher', 'montagem-inteiro', 'montagem-fundo', 'montagem-webcam']
        .filter(id => tela.queryByTestId(id));
      cleanup();
      return resultado;
    };
    expect(await montagem({})).toEqual(['montagem-preencher']);
    expect(await montagem({ enquadramento_vertical: 'inteiro' })).toEqual(['montagem-inteiro', 'montagem-fundo']);
    expect(await montagem({ enquadramento_vertical: 'inteiro', fundo_inteiro: 'preto' })).toEqual(['montagem-inteiro']);
    expect(await montagem({ modo_estudio_ativo: true, crop_webcam: { x: 70, y: 5, w: 25, h: 25 } })).toEqual(['montagem-webcam']);
  });

  it('desistir na confirmação não envia nada', async () => {
    const { aplicados } = backend();
    const janela = await abrirCorte1({ ask: vi.fn(async () => false) });
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Correções' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy());
    expect(aplicados).toHaveLength(0);
  });

  it('os limites do corte mudam pelos campos exatos e voltam com Restaurar', async () => {
    const { aplicados } = backend();
    const janela = await abrirCorte1();
    fireEvent.change(within(janela).getByRole('spinbutton', { name: 'Tempo exato do início, em segundos' }), { target: { value: '10.5' } });
    fireEvent.change(within(janela).getByRole('spinbutton', { name: 'Tempo exato do fim, em segundos' }), { target: { value: '50' } });
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Correções' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0]).toMatchObject({ inicio: 10.5, fim: 50 });
  });

  it('Restaurar limites iniciais volta à escolha da IA', async () => {
    backend();
    const janela = await abrirCorte1();
    const inicio = within(janela).getByRole('spinbutton', { name: 'Tempo exato do início, em segundos' });
    fireEvent.change(inicio, { target: { value: '10' } });
    expect(inicio.value).toBe('10');
    fireEvent.click(within(janela).getByRole('button', { name: 'Restaurar limites iniciais' }));
    expect(inicio.value).toBe('15');
  });

  it('o enquadramento só vai no pedido quando foi mudado, e Desfazer volta ao salvo', async () => {
    const { aplicados } = backend();
    const janela = await abrirCorte1();
    fireEvent.click(within(janela).getByRole('tab', { name: /Enquadramento/ }));
    const webcam = within(janela).getByRole('checkbox', { name: 'Webcam neste corte' });
    const desfazer = within(janela).getByRole('button', { name: 'Desfazer ajustes' });
    expect(desfazer.disabled).toBe(true);
    fireEvent.click(webcam);
    expect(within(janela).getAllByText('· alterado').length).toBeGreaterThan(0);
    fireEvent.click(desfazer);
    expect(webcam.checked).toBe(false);
    fireEvent.click(webcam);
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Correções' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0].enquadramento.modo_estudio_ativo).toBe(true);
  });

  it('a Revisão abre na etapa Texto; as setas passam por Enquadramento e voltam, sem os efeitos', async () => {
    backend();
    const janela = await abrirCorte1();
    expect(within(janela).getByRole('heading', { name: 'Revisar Corte' })).toBeTruthy();
    const abas = within(janela).getAllByRole('tab');
    expect(abas.map(aba => aba.textContent)).toEqual(['①Texto e título', '②Enquadramento']);
    const [texto, enquadramento] = abas;
    expect(texto.getAttribute('aria-selected')).toBe('true');
    expect(within(janela).getByRole('tabpanel').id).toBe('etapa-texto');
    fireEvent.click(enquadramento);
    expect(within(janela).getByRole('tabpanel').id).toBe('etapa-enquadramento');
    fireEvent.keyDown(enquadramento, { key: 'ArrowRight' });
    expect(texto.getAttribute('aria-selected')).toBe('true');
    expect(within(janela).queryByRole('region', { name: 'Efeitos' })).toBeNull();
  });

  it('a Edição abre direto nos efeitos, sem abas, e mostra o intervalo que a Revisão deixou', async () => {
    backend();
    const { janela, painel } = await editarCorte1();
    expect(within(janela).getByRole('heading', { name: 'Editar Corte' })).toBeTruthy();
    expect(within(janela).queryAllByRole('tab')).toEqual([]);
    expect(within(janela).getByText(/Usando o corte revisado: 15,0 s → 45,0 s \(30,0 s\)/)).toBeTruthy();
    expect(painel.getByText(/Nenhum efeito ainda/)).toBeTruthy();
    // Legendas e enquadramento são da Revisão.
    expect(within(janela).queryByRole('textbox', { name: 'Texto da legenda 1' })).toBeNull();
  });

  it('Efeitos: a biblioteca põe o efeito no ponto do vídeo, o bloco ajusta e o Aplicar leva a lista', async () => {
    const { aplicados } = backend();
    const { janela, painel } = await editarCorte1();
    expect(painel.getByText(/Nenhum efeito ainda/)).toBeTruthy();
    fireEvent.click(painel.getByRole('button', { name: /^Velocidade/ }));
    // Entrou no começo do corte (15 s do original), com 3 s e 2x; o bloco já vem selecionado.
    expect(painel.getByRole('button', { name: 'Velocidade 2x, de 0,0 s a 3,0 s' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(painel.getByRole('radio', { name: '4x' }));
    fireEvent.click(painel.getByRole('button', { name: /Zoom de impacto/ }));
    fireEvent.click(painel.getByRole('radio', { name: 'Forte' }));
    fireEvent.click(painel.getByRole('button', { name: /^Flash/ }));
    // A onda do áudio aparece no fundo da faixa Áudio e tempo.
    expect(await screen.findByTestId('onda-audio')).toBeTruthy();
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Edição' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0].efeitos).toEqual([
      { tipo: 'velocidade', inicio: 15, fim: 18, fator: 4 },
      { tipo: 'zoom', inicio: 15, fim: 16, intensidade: 'forte' },
      { tipo: 'flash', inicio: 15, fim: 15.4 },
    ]);
  });

  it('Efeitos: Termina aqui no começo do bloco para em 0,3 s, e o pedaço vai válido no Aplicar', async () => {
    const { aplicados } = backend();
    const { janela, painel } = await editarCorte1();
    // O caso relatado: o fim marcado em cima do começo deixava o pedaço com 0 s; a tela não avisava e o
    // servidor recusava no Aplicar.
    fireEvent.click(painel.getByRole('button', { name: /^Remover pedaço/ }));
    fireEvent.click(painel.getByRole('button', { name: /Termina aqui/ }));
    expect(painel.getByRole('button', { name: 'Remover pedaço, de 0,0 s a 0,3 s' })).toBeTruthy();
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Edição' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0].efeitos).toEqual([{ tipo: 'remover', inicio: 15, fim: 15.3 }]);
  });

  it('Efeitos: arrastar as bordas do bloco muda o começo e o fim, com o mínimo de 0,3 s', async () => {
    const { aplicados } = backend();
    const { janela, painel } = await editarCorte1();
    painel.getByTestId('trilho-efeitos').getBoundingClientRect = () => ({ left: 0, width: 900, top: 0, height: 100 });
    const ponto = segundos => (segundos - 15) / 30 * 900;   // o corte 1 vai de 15 s a 45 s
    fireEvent.click(painel.getByRole('button', { name: /^Remover pedaço/ }));   // 15 s a 16 s
    const arrastar = (lado, segundos) => {
      const borda = painel.getByTestId(`borda-${lado}-0`);
      fireEvent.pointerDown(borda, { clientX: 0, buttons: 1 });
      fireEvent.pointerMove(borda, { clientX: ponto(segundos), buttons: 1 });
      fireEvent.pointerUp(borda);
    };
    arrastar('fim', 20);
    expect(painel.getByRole('button', { name: 'Remover pedaço, de 0,0 s a 5,0 s' })).toBeTruthy();
    arrastar('inicio', 17);
    expect(painel.getByRole('button', { name: 'Remover pedaço, de 2,0 s a 5,0 s' })).toBeTruthy();
    arrastar('inicio', 25);   // além do fim: para a 0,3 s dele
    expect(painel.getByRole('button', { name: 'Remover pedaço, de 4,7 s a 5,0 s' })).toBeTruthy();
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Edição' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0].efeitos).toEqual([{ tipo: 'remover', inicio: 19.7, fim: 20 }]);
  });

  it('Efeitos: Rampa de velocidade, Replay lento, congelar e zoom num canto vão com as opções no Aplicar', async () => {
    const { aplicados } = backend();
    const { janela, painel } = await editarCorte1();
    const irPara = segundos => {
      painel.getByTestId('linha-efeitos').getBoundingClientRect = () => ({ left: 0, width: 900, top: 0, height: 100 });
      painel.getByTestId('trilho-efeitos').getBoundingClientRect = () => ({ left: 0, width: 900, top: 0, height: 100 });
      fireEvent.pointerDown(painel.getByTestId('linha-efeitos'), { clientX: segundos / 30 * 900, buttons: 1 });
    };
    // Itens próprios na biblioteca: a Rampa é a Velocidade em rampa; o Replay lento, o Replay em 0,5x.
    fireEvent.click(painel.getByRole('button', { name: /^Rampa de velocidade/ }));
    expect(painel.getByRole('button', { name: 'Rampa de velocidade 2x, de 0,0 s a 3,0 s' })).toBeTruthy();
    expect(painel.getByText(/muda aos poucos no começo do bloco/)).toBeTruthy();
    irPara(5);
    fireEvent.click(painel.getByRole('button', { name: /^Replay lento/ }));
    expect(painel.getByRole('button', { name: 'Replay lento, de 5,0 s a 7,0 s' })).toBeTruthy();
    irPara(10);
    fireEvent.click(painel.getByRole('button', { name: /^Congelar/ }));
    // Um instante só: sem Começa/Termina, com Mover para aqui e o tempo parado.
    expect(painel.queryByRole('button', { name: /Começa aqui/ })).toBeNull();
    fireEvent.click(painel.getByRole('radio', { name: '2 s' }));
    expect(painel.getByRole('button', { name: 'Congelar 2 s, em 10,0 s' })).toBeTruthy();
    irPara(20);
    fireEvent.click(painel.getByRole('button', { name: /^Zoom de impacto/ }));
    fireEvent.click(painel.getByRole('radio', { name: 'Em cima, à direita' }));
    irPara(25);
    fireEvent.click(painel.getByRole('button', { name: /^Glitch/ }));
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Edição' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0].efeitos).toEqual([
      { tipo: 'velocidade', inicio: 15, fim: 18, fator: 2, rampa: true },
      { tipo: 'replay', inicio: 20, fim: 22, fator: 0.5 },
      { tipo: 'congelar', inicio: 25, fim: 25, segundos: 2 },
      { tipo: 'zoom', inicio: 35, fim: 36, intensidade: 'medio', x: 100, y: 0 },
      { tipo: 'glitch', inicio: 40, fim: 40.5 },
    ]);
  });

  it('Efeitos: o clique na linha do tempo vale pela área das faixas, sem a coluna dos nomes', async () => {
    backend();
    const { painel } = await editarCorte1();
    // Linha inteira de 0 a 900 px; as faixas começam em 100 px (depois dos nomes) e têm 800 px.
    painel.getByTestId('linha-efeitos').getBoundingClientRect = () => ({ left: 0, width: 900, top: 0, height: 100 });
    painel.getByTestId('trilho-efeitos').getBoundingClientRect = () => ({ left: 100, width: 800, top: 0, height: 100 });
    fireEvent.pointerDown(painel.getByTestId('linha-efeitos'), { clientX: 500, buttons: 1 });
    // Meio das faixas = meio do corte de 30 s.
    expect(painel.getByText('15,0 s / 30,0 s')).toBeTruthy();
    fireEvent.pointerDown(painel.getByTestId('linha-efeitos'), { clientX: 140, buttons: 1 });
    expect(painel.getByText('1,5 s / 30,0 s')).toBeTruthy();
  });

  it('Efeitos: as emendas da montagem aparecem na linha do tempo', async () => {
    backend({ corte: { ...CORTE, emendas: [10, 25, 30, 50] } });
    const { painel } = await editarCorte1();
    // Só as que caem dentro do corte (15 s a 45 s), na posição certa da faixa.
    expect(painel.getAllByTestId('emenda').map(marca => marca.style.left)).toEqual(['33.3333%', '50%']);
    expect(painel.getByText(/onde um trecho encontra o outro \(2\)/)).toBeTruthy();
  });

  it('Efeitos: sem montagem, nenhuma emenda nem legenda delas', async () => {
    backend();
    const { painel } = await editarCorte1();
    expect(painel.queryAllByTestId('emenda')).toEqual([]);
    expect(painel.queryByText(/onde um trecho encontra o outro/)).toBeNull();
  });

  it('Efeitos: a biblioteca mostra a descrição do efeito sob o mouse', async () => {
    backend();
    const { painel } = await editarCorte1();
    const dica = painel.getByTestId('dica-biblioteca');
    expect(dica.textContent).toMatch(/onde o vídeo está parado/);
    fireEvent.mouseEnter(painel.getByRole('button', { name: /Remover pedaço/ }));
    expect(dica.textContent).toMatch(/^Remover pedaço: Tira um trecho do meio/);
    fireEvent.mouseLeave(painel.getByRole('button', { name: /Remover pedaço/ }));
    expect(dica.textContent).toMatch(/onde o vídeo está parado/);
  });

  it('Efeitos: com Velocidade e Remover sobrepostos, o Aplicar não sai e mostra o problema', async () => {
    const { aplicados } = backend({ corte: { ...CORTE, efeitos: [
      { tipo: 'velocidade', inicio: 16, fim: 20, fator: 2 }, { tipo: 'remover', inicio: 19, fim: 21 }] } });
    const { janela, painel } = await editarCorte1();
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Edição' }));
    await waitFor(() => expect(within(janela).getAllByText(/estão sobrepostos/).length).toBeGreaterThan(0));
    expect(aplicados).toHaveLength(0);
    // Excluir o bloco resolve.
    fireEvent.click(painel.getByRole('button', { name: /Remover pedaço, de/ }));
    fireEvent.click(painel.getByRole('button', { name: 'Excluir efeito' }));
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Edição' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0].efeitos).toEqual([{ tipo: 'velocidade', inicio: 16, fim: 20, fator: 2 }]);
  });

  it('na Revisão, um problema nos efeitos não deixa aplicar e diz para ajustar na Edição', async () => {
    const { aplicados } = backend({ corte: { ...CORTE, efeitos: [
      { tipo: 'velocidade', inicio: 16, fim: 20, fator: 2 }, { tipo: 'remover', inicio: 19, fim: 21 }] } });
    const janela = await abrirCorte1();
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Correções' }));
    expect(await within(janela).findByText(/estão sobrepostos.*Ajuste os efeitos na Edição de Cortes\./)).toBeTruthy();
    expect(aplicados).toHaveLength(0);
  });

  it('Efeitos fora do intervalo atual ficam guardados: vão inteiros nos dois Aplicar e não contam', async () => {
    // O corte foi encurtado para 15–45 s depois de um zoom em 50 s: o zoom volta se o corte aumentar.
    const foraDoCorte = { tipo: 'zoom', inicio: 50, fim: 51, intensidade: 'leve' };
    const dentro = { tipo: 'flash', inicio: 20, fim: 20.4 };
    const { aplicados } = backend({ corte: { ...CORTE, efeitos: [dentro, foraDoCorte] } });
    // A Revisão avisa só do que vale no corte e manda a lista inteira, sem mexer nela.
    const revisao = await abrirCorte1();
    expect(within(revisao).getByText('Este corte tem 1 efeito(s). Eles continuam como estão; para mexer neles, use a Edição de Cortes.')).toBeTruthy();
    fireEvent.click(within(revisao).getByRole('button', { name: 'Aplicar Correções' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0].efeitos).toEqual([dentro, foraDoCorte]);
    cleanup();
    // A Edição conta o que ficou de fora.
    const { janela } = await editarCorte1();
    expect(within(janela).getByText(/1 efeito\(s\) ficaram fora desse intervalo/)).toBeTruthy();
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Edição' }));
    await waitFor(() => expect(aplicados).toHaveLength(2));
    expect(aplicados[1].efeitos).toEqual([dentro, foraDoCorte]);
  });

  it('Voltar sem mudança fecha direto, sem perguntar', async () => {
    backend();
    const ask = vi.fn(async () => true);
    const janela = await abrirCorte1({ ask });
    fireEvent.click(within(janela).getByRole('button', { name: 'Voltar' }));
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Texto da legenda 1' })).toBeNull());
    expect(ask).not.toHaveBeenCalled();
  });

  it('com mudança, Voltar pergunta antes de descartar; dizer não mantém a edição aberta', async () => {
    backend();
    const ask = vi.fn(async () => false);
    const janela = await abrirCorte1({ ask });
    fireEvent.change(within(janela).getByRole('textbox', { name: 'Texto da legenda 1' }), { target: { value: 'texto novo' } });
    fireEvent.click(within(janela).getByRole('button', { name: 'Voltar' }));
    await waitFor(() => expect(ask).toHaveBeenCalledWith('Fechar a edição? Alterações não aplicadas serão descartadas.', 'Revisão de Cortes'));
    expect(within(janela).getByRole('textbox', { name: 'Texto da legenda 1' })).toBeTruthy();
    ask.mockResolvedValue(true);
    fireEvent.click(within(janela).getByRole('button', { name: 'Voltar' }));
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Texto da legenda 1' })).toBeNull());
  });
});

describe('Revisão de Cortes: título no vídeo', () => {
  it('o título salvo abre no campo; editar limpa quebras e comandos, e Aplicar envia', async () => {
    const { aplicados } = backend({ marca: { ...MARCA, mostrar_titulo: true } });
    CORTE.titulo = 'O chefe caiu';
    try {
      const janela = await abrirCorte1({ ask: vi.fn(async () => true) });
      const campo = within(janela).getByRole('textbox', { name: /Título no vídeo/ });
      expect(campo.value).toBe('O chefe caiu');
      await waitFor(() => expect(within(janela).getByTestId('titulo-na-previa').textContent).toBe('O chefe caiu'));
      fireEvent.change(campo, { target: { value: 'Caiu {de}\nnovo' } });
      expect(campo.value).toBe('Caiu de novo');
      expect(within(janela).getByTestId('titulo-na-previa').textContent).toBe('Caiu de novo');
      fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Correções' }));
      await waitFor(() => expect(aplicados).toHaveLength(1));
      expect(aplicados[0].titulo).toBe('Caiu de novo');
    } finally { delete CORTE.titulo; }
  });

  it('com o título desligado na Marca, avisa; corte sem título envia vazio', async () => {
    const { aplicados } = backend();
    const janela = await abrirCorte1({ ask: vi.fn(async () => true) });
    expect(await within(janela).findByText(/O título está desligado na Marca do Canal/)).toBeTruthy();
    expect(within(janela).queryByTestId('titulo-na-previa')).toBeNull();
    expect(within(janela).getByText('Título desligado na Marca do Canal')).toBeTruthy();
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Correções' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0].titulo).toBe('');
  });

  it('a legenda muda de altura só neste corte, na prévia, e volta ao padrão da Marca', async () => {
    const { aplicados } = backend();
    const janela = await abrirCorte1({ ask: vi.fn(async () => true) });
    const bloco = await within(janela).findByTestId('posicao-legenda-corte');
    expect(bloco.textContent).toContain('Segue a Marca do Canal');
    expect(bloco.textContent).not.toContain('alterado');
    const legenda = within(janela).getByRole('slider', { name: 'Altura da legenda neste corte' });
    expect(legenda.textContent).toBe('Olha isso');
    const inicial = Number(legenda.getAttribute('aria-valuenow'));
    fireEvent.keyDown(legenda, { key: 'ArrowUp', shiftKey: true });
    expect(legenda.getAttribute('aria-valuenow')).toBe(String(Math.round(inicial - 5)));
    expect(legenda.style.top).toBe(`${inicial - 5}%`);
    expect(bloco.textContent).toContain('alterado');
    // Voltar ao padrão tira a altura do corte; mudar de novo e Aplicar envia a deste corte.
    fireEvent.click(within(bloco).getByRole('button', { name: 'Voltar ao padrão da Marca' }));
    expect(bloco.textContent).not.toContain('alterado');
    expect(legenda.style.top).toBe('');
    fireEvent.keyDown(legenda, { key: 'ArrowDown' });
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Correções' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0].altura_legenda).toBe(inicial + 1);
  });

  it('a altura salva no corte abre marcada como alterada; sem mudança, Aplicar envia a mesma', async () => {
    const { aplicados } = backend({ corte: { ...CORTE, altura_legenda: 40 } });
    const ask = vi.fn(async () => true);
    const janela = await abrirCorte1({ ask });
    const bloco = await within(janela).findByTestId('posicao-legenda-corte');
    expect(bloco.textContent).toContain('alterado');
    expect(bloco.textContent).toContain('40%');
    expect(within(janela).getByRole('slider', { name: 'Altura da legenda neste corte' }).style.top).toBe('40%');
    fireEvent.click(within(janela).getByRole('button', { name: 'Aplicar Correções' }));
    await waitFor(() => expect(aplicados).toHaveLength(1));
    expect(aplicados[0].altura_legenda).toBe(40);
    expect(ask.mock.calls.at(-1)[0]).toContain('Legenda: altura de 40% só neste corte.');
  });

  it('mudar só o título conta como mudança ao fechar', async () => {
    backend();
    const ask = vi.fn(async () => false);
    const janela = await abrirCorte1({ ask });
    fireEvent.change(within(janela).getByRole('textbox', { name: /Título no vídeo/ }), { target: { value: 'Novo' } });
    fireEvent.click(within(janela).getByRole('button', { name: 'Voltar' }));
    await waitFor(() => expect(ask).toHaveBeenCalled());
  });
});
