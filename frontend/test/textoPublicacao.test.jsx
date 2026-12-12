// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { TextoPublicacao } from '../src/components/pipeline/TextoPublicacao';
import { listaDeHashtags, textoCompleto, textoDeHashtags } from '../src/textoPublicacao';
import { renderizar, simularNavegador } from './telas';

// Texto para publicar: a IA sugere só quando pedem, tudo é editável, salvo com o corte e copiável.

const NOME = 'corte_20261212_120000_abcd1234_1.mp4';
const SUGESTAO = { titulo: 'O boss caiu em 10 segundos', descricao: 'Na raid, o grupo derruba o boss.', hashtags: ['NewWorld', 'raid'] };

/** fetch falso que guarda cada pedido; ``rotas`` responde por caminho com { status, corpo } ou o corpo. */
function api(rotas) {
  const pedidos = [];
  const fetch = vi.fn(async (url, opcoes = {}) => {
    const caminho = String(url).replace(/^\/api/, '').split('?')[0];
    const corpoPedido = opcoes.body ? JSON.parse(opcoes.body) : null;
    pedidos.push({ caminho, url: String(url), corpo: corpoPedido });
    const resposta = typeof rotas[caminho] === 'function' ? rotas[caminho](corpoPedido) : rotas[caminho];
    const { status = 200, corpo = resposta } = resposta?.status ? resposta : {};
    return { ok: status < 400, status, json: async () => corpo };
  });
  return { fetch, pedidos };
}

async function abrir() {
  fireEvent.click(screen.getByRole('button', { name: '📝 Texto para publicar' }));
  return screen.findByRole('dialog', { name: 'Texto para publicar' });
}

describe('Texto para publicar', () => {
  let copiados;
  beforeEach(() => {
    simularNavegador();
    copiados = [];
    vi.stubGlobal('navigator', { ...globalThis.navigator, clipboard: { writeText: async texto => { copiados.push(texto); } } });
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); localStorage.clear(); });

  it('converte hashtags entre o campo e a lista, e monta o Copiar tudo', () => {
    expect(listaDeHashtags('#newworld  #pvp,raid ##')).toEqual(['newworld', 'pvp', 'raid']);
    expect(textoDeHashtags(['a', 'b'])).toBe('#a #b');
    expect(textoCompleto({ titulo: ' T ', descricao: '', hashtags: 'a #b' })).toBe('T\n\n#a #b');
  });

  it('abre com o texto salvo e não chama a IA sozinho', async () => {
    const { fetch, pedidos } = api({ '/publicacao': SUGESTAO });
    vi.stubGlobal('fetch', fetch);
    renderizar(<TextoPublicacao nome={NOME} rotulo="Corte 1 · 12/12" />);
    await abrir();
    expect(await screen.findByDisplayValue('O boss caiu em 10 segundos')).toBeTruthy();
    expect(screen.getByDisplayValue('#NewWorld #raid')).toBeTruthy();
    expect(pedidos.map(p => p.caminho)).toEqual(['/publicacao']);
    expect(pedidos[0].url).toContain(`nome=${encodeURIComponent(NOME)}`);
    expect(screen.getByRole('button', { name: '✨ Sugerir de novo' })).toBeTruthy();
  });

  it('sugere com a IA levando os termos do jogo, e Voltar desfaz para o texto anterior', async () => {
    localStorage.setItem('clippro_pipeline_termos', 'New World, raid');
    const { fetch, pedidos } = api({
      '/publicacao': { titulo: 'Meu título', descricao: '', hashtags: [] },
      '/publicacao/sugerir': SUGESTAO,
      '/publicacao/salvar': corpo => ({ titulo: corpo.titulo, descricao: corpo.descricao, hashtags: corpo.hashtags }),
    });
    vi.stubGlobal('fetch', fetch);
    renderizar(<TextoPublicacao nome={NOME} rotulo="Corte 1" />);
    await abrir();
    await screen.findByDisplayValue('Meu título');
    fireEvent.click(screen.getByRole('button', { name: '✨ Sugerir de novo' }));
    expect(await screen.findByDisplayValue('O boss caiu em 10 segundos')).toBeTruthy();
    expect(pedidos.find(p => p.caminho === '/publicacao/sugerir').corpo).toEqual({ nome: NOME, termos: 'New World, raid' });
    fireEvent.click(screen.getByRole('button', { name: '↶ Voltar ao texto anterior' }));
    expect(await screen.findByDisplayValue('Meu título')).toBeTruthy();
    await waitFor(() => expect(pedidos.at(-1)).toMatchObject({ caminho: '/publicacao/salvar', corpo: { titulo: 'Meu título' } }));
  });

  it('salva ao sair do campo editado, com as hashtags limpas que voltaram do servidor', async () => {
    const { fetch, pedidos } = api({
      '/publicacao': { titulo: '', descricao: '', hashtags: [] },
      '/publicacao/salvar': corpo => ({ ...corpo, hashtags: ['newworld', 'pvp'] }),
    });
    vi.stubGlobal('fetch', fetch);
    renderizar(<TextoPublicacao nome={NOME} rotulo="Corte 1" />);
    await abrir();
    await waitFor(() => expect(screen.getByRole('button', { name: '✨ Sugerir com a IA' }).disabled).toBe(false));
    const hashtags = screen.getByPlaceholderText('#newworld #pvp #cortes');
    fireEvent.change(hashtags, { target: { value: '#newworld #pvp! #newworld' } });
    fireEvent.blur(hashtags);
    await waitFor(() => expect(hashtags.value).toBe('#newworld #pvp'));
    expect(pedidos.at(-1).corpo).toEqual({ nome: NOME, titulo: '', descricao: '', hashtags: ['newworld', 'pvp!', 'newworld'] });
    expect(screen.getByText('✓ Salvo com o corte.')).toBeTruthy();
    // Sair de novo sem mudar nada não salva outra vez.
    const total = pedidos.length;
    fireEvent.blur(hashtags);
    expect(pedidos.length).toBe(total);
  });

  it('copia cada parte e tudo junto', async () => {
    vi.stubGlobal('fetch', api({ '/publicacao': SUGESTAO }).fetch);
    renderizar(<TextoPublicacao nome={NOME} rotulo="Corte 1" />);
    await abrir();
    await screen.findByDisplayValue('O boss caiu em 10 segundos');
    fireEvent.click(screen.getAllByRole('button', { name: 'Copiar' })[2]);
    await waitFor(() => expect(copiados).toEqual(['#NewWorld #raid']));
    fireEvent.click(screen.getByRole('button', { name: 'Copiar tudo' }));
    await waitFor(() => expect(copiados[1]).toBe('O boss caiu em 10 segundos\n\nNa raid, o grupo derruba o boss.\n\n#NewWorld #raid'));
    expect(screen.getByText('✓ Título, descrição e hashtags copiados.')).toBeTruthy();
  });

  it('mostra a frase do servidor quando a IA não pode sugerir e mantém o que estava escrito', async () => {
    vi.stubGlobal('fetch', api({
      '/publicacao': { titulo: 'Meu título', descricao: '', hashtags: [] },
      '/publicacao/sugerir': { status: 409, corpo: { detail: 'O Ollama não respondeu. Abra o Ollama e tente de novo.' } },
    }).fetch);
    renderizar(<TextoPublicacao nome={NOME} rotulo="Corte 1" />);
    await abrir();
    await screen.findByDisplayValue('Meu título');
    fireEvent.click(screen.getByRole('button', { name: '✨ Sugerir de novo' }));
    expect((await screen.findByRole('alert')).textContent).toBe('O Ollama não respondeu. Abra o Ollama e tente de novo.');
    expect(screen.getByDisplayValue('Meu título')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '↶ Voltar ao texto anterior' })).toBeNull();
  });
});
