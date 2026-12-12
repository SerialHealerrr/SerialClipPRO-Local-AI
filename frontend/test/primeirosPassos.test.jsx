// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { StepsTab } from '../src/components/tabs/StepsTab';
import { renderizar, simularNavegador, t } from './telas';

// Primeiros Passos: conferir as dependências e escolher o modelo de IA da curadoria.

const LLAMA = { id: 'llama3.2:3b', nome: 'Llama 3.2 3B', perfil: 'Leve', memoria_gb: 2.5, tamanho_gb: 2, cabe_na_gpu: true,
  descricao: 'Rápido e leve.' };
const GEMMA = { id: 'gemma4:12b', nome: 'Gemma 4 12B', perfil: 'Recomendado', memoria_gb: 9.5, tamanho_gb: 8.1, cabe_na_gpu: false,
  descricao: 'Mais preciso.' };
const IA = { ollama_online: true, modelo_instalado: true, modelo: 'llama3.2:3b', modelo_id: 'llama3.2:3b',
  memoria_gpu_gb: 8, instalados: [LLAMA, GEMMA] };
const AMBIENTE = { dependencias: { ffmpeg: 'ok', ollama: 'ok' }, pasta_dados: 'C:\\Dados\\ClipPRO', observacao: 'Tudo pronto.' };

/** Backend falso: /ia com estado (o PUT troca o modelo) e /ambiente; `falhar` devolve erro 500 com detalhe. */
function backend({ ia = IA, falhar = {} } = {}) {
  let atual = { ...ia };
  const pedidos = [];
  const fetch = vi.fn(async (url, opcoes = {}) => {
    const caminho = String(url).replace(/^\/api/, '').split('?')[0];
    const metodo = opcoes.method || 'GET';
    pedidos.push({ caminho, metodo, corpo: opcoes.body });
    if (falhar[caminho]) return { ok: false, status: 500, statusText: '', json: async () => ({ detail: falhar[caminho] }) };
    if (caminho === '/ia' && metodo === 'PUT') {
      const { modelo } = JSON.parse(opcoes.body);
      atual = { ...atual, modelo, modelo_id: modelo };
    }
    const corpo = caminho === '/ambiente' ? AMBIENTE : atual;
    return { ok: true, status: 200, statusText: '', json: async () => corpo };
  });
  vi.stubGlobal('fetch', fetch);
  return { pedidos };
}

// Lista aberta de modelos: uma linha (radio) por modelo; a marcada é a escolha atual.
const linhas = () => screen.getAllByRole('radio');
const marcada = () => linhas().find(l => l.getAttribute('aria-checked') === 'true');
const escolher = nome => fireEvent.click(screen.getByRole('radio', { name: new RegExp(nome) }));

beforeEach(() => simularNavegador());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Primeiros Passos: dependências', () => {
  it('mostra o resultado da verificação com a pasta dos arquivos', async () => {
    backend();
    renderizar(<StepsTab />);
    fireEvent.click(screen.getByRole('button', { name: t('passos.verificar') }));
    expect(await screen.findByText('ffmpeg: ok')).toBeTruthy();
    expect(screen.getByText('ollama: ok')).toBeTruthy();
    expect(screen.getByText(t('passos.seusArquivos', { pasta: AMBIENTE.pasta_dados }))).toBeTruthy();
    expect(screen.getByText('Tudo pronto.')).toBeTruthy();
  });

  it('mostra o erro do backend quando a verificação falha', async () => {
    backend({ falhar: { '/ambiente': 'Falha ao verificar' } });
    renderizar(<StepsTab />);
    fireEvent.click(screen.getByRole('button', { name: t('passos.verificar') }));
    expect(await screen.findByText('Falha ao verificar')).toBeTruthy();
    expect(screen.queryByText('ffmpeg: ok')).toBeNull();
  });
});

describe('Primeiros Passos: modelo de IA', () => {
  it('lista os modelos instalados com memória em vírgula e avisa o que não cabe na placa', async () => {
    backend();
    renderizar(<StepsTab />);
    expect(screen.getByText(t('passos.consultandoOllama'))).toBeTruthy();
    await waitFor(() => expect(marcada().textContent).toContain(LLAMA.nome));
    expect(linhas().map(l => l.textContent)).toEqual([
      `Llama 3.2 3BLeve${t('passos.emUsoCurto')}${t('passos.gbVideo', { gb: '2,5' })}`,
      `Gemma 4 12BRecomendado${t('passos.naoCabe')}${t('passos.gbVideo', { gb: '9,5' })}`,
    ]);
    expect(screen.queryByText(t('passos.memoriaInsuficiente', { gb: '8' }))).toBeNull();
    escolher(GEMMA.nome);
    expect(screen.getByText(t('passos.memoriaInsuficiente', { gb: '8' }))).toBeTruthy();
  });

  it('em inglês os decimais usam ponto', async () => {
    backend();
    renderizar(<StepsTab />, { idioma: 'en' });
    await waitFor(() => expect(marcada().textContent).toContain(LLAMA.nome));
    expect(linhas()[0].textContent).toContain('2.5');
  });

  it('o modelo em uso aparece como Selecionado e o botão só libera ao escolher outro', async () => {
    const { pedidos } = backend();
    renderizar(<StepsTab />);
    await waitFor(() => expect(marcada().textContent).toContain(LLAMA.nome));
    const botao = screen.getByRole('button', { name: t('passos.selecionado') });
    expect(botao.disabled).toBe(true);
    escolher(GEMMA.nome);
    fireEvent.click(screen.getByRole('button', { name: t('passos.selecionar') }));
    expect(await screen.findByText(t('passos.modeloSalvo', { nome: GEMMA.nome }))).toBeTruthy();
    expect(pedidos.filter(p => p.metodo === 'PUT')).toEqual([{ caminho: '/ia', metodo: 'PUT', corpo: JSON.stringify({ modelo: GEMMA.id }) }]);
    expect(screen.getByRole('button', { name: t('passos.selecionado') }).disabled).toBe(true);
  });

  it('erro ao salvar aparece e mantém a escolha para tentar de novo', async () => {
    backend({ falhar: {} });
    renderizar(<StepsTab />);
    await waitFor(() => expect(marcada().textContent).toContain(LLAMA.nome));
    // A partir daqui o PUT falha.
    const fetchOriginal = globalThis.fetch;
    vi.stubGlobal('fetch', vi.fn(async (url, opcoes = {}) => (opcoes.method === 'PUT'
      ? { ok: false, status: 500, statusText: '', json: async () => ({ detail: 'Ollama não respondeu' }) }
      : fetchOriginal(url, opcoes))));
    escolher(GEMMA.nome);
    fireEvent.click(screen.getByRole('button', { name: t('passos.selecionar') }));
    expect(await screen.findByText('Ollama não respondeu')).toBeTruthy();
    expect(marcada().textContent).toContain(GEMMA.nome);
    expect(screen.getByRole('button', { name: t('passos.selecionar') }).disabled).toBe(false);
  });

  it('explica que o Ollama não pede conta e pode ficar só na bandeja, nos dois layouts', async () => {
    backend();
    renderizar(<StepsTab />);
    expect(screen.getByText(t('passos.ollamaSemConta'))).toBeTruthy();
    await waitFor(() => expect(marcada()).toBeTruthy());
    cleanup();
    renderizar(<StepsTab />);
    expect(screen.getByText(t('passos.ollamaSemConta'))).toBeTruthy();
    await waitFor(() => expect(marcada()).toBeTruthy());
  });

  it('Ollama fechado: avisa e o botão de atualizar consulta de novo', async () => {
    const { pedidos } = backend({ ia: { ...IA, ollama_online: false, instalados: [] } });
    renderizar(<StepsTab />);
    expect(await screen.findByText(t('passos.ollamaOffline'))).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    // O painel Hardware & Pastas, ao lado, também consulta /ia ao abrir: conta só o que o botão acrescenta.
    const consultas = () => pedidos.filter(p => p.caminho === '/ia').length;
    await waitFor(() => expect(consultas()).toBe(2));
    fireEvent.click(screen.getByRole('button', { name: t('passos.atualizarModelos') }));
    await waitFor(() => expect(consultas()).toBe(3));
  });

  it('modelo configurado ausente: avisa e mantém o nome dele na lista', async () => {
    backend({ ia: { ...IA, modelo_instalado: false, modelo: 'qwen3:8b', modelo_id: 'qwen3:8b' } });
    renderizar(<StepsTab />);
    expect(await screen.findByText(t('passos.modeloAusente', { modelo: 'qwen3:8b' }))).toBeTruthy();
    expect(marcada().textContent).toBe(`qwen3:8b${t('passos.naoInstalado')}`);
    expect(screen.getByRole('button', { name: t('passos.selecionado') }).disabled).toBe(true);
  });
});

it('o botão do próximo passo abre o Como Usar na Curadoria', () => {
  backend();
  const ouvinte = vi.fn();
  window.addEventListener('clippro:como-usar', ouvinte);
  renderizar(<StepsTab />);
  fireEvent.click(screen.getByRole('button', { name: new RegExp(t('passos.proximoBotao')) }));
  window.removeEventListener('clippro:como-usar', ouvinte);
  expect(ouvinte).toHaveBeenCalledTimes(1);
  expect(ouvinte.mock.calls[0][0].detail).toBe('curadoria');
});
