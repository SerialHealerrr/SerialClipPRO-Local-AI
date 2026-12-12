// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useEffect, useState } from 'react';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { MeusTrechos } from '../src/components/pipeline/MeusTrechos';
import { fetchFalso, renderizar, simularNavegador } from './telas';

// Eu marco os trechos com um vídeo do computador: o player com a linha do tempo marca os tempos assistindo.

const lista = { atual: [] };
function Trechos({ inicial = [], modoInput = 'arquivo', entrada = 'C:/videos/live.mp4' }) {
  const [trechos, setTrechos] = useState(inicial);
  const [aberto, setAberto] = useState(true);
  useEffect(() => { lista.atual = trechos; }, [trechos]);
  return <MeusTrechos entrada={entrada} modoInput={modoInput} trechos={trechos} setTrechos={setTrechos}
    carregando={false} aberto={aberto} setAberto={setAberto} />;
}

// O jsdom não toca vídeo: a duração e o ponto atual são simulados no elemento.
async function videoPronto(duracao = 600) {
  const video = await screen.findByLabelText('Vídeo para marcar os trechos');
  Object.defineProperty(video, 'duration', { configurable: true, value: duracao });
  let atual = 0;
  Object.defineProperty(video, 'currentTime', { configurable: true, get: () => atual, set: valor => { atual = valor; } });
  fireEvent.loadedMetadata(video);
  return {
    video,
    tocarAte(segundos) { atual = segundos; fireEvent.timeUpdate(video); },
  };
}

describe('Player dos trechos', () => {
  beforeEach(() => {
    simularNavegador();
    vi.stubGlobal('fetch', fetchFalso({ '/video-local': { url: '/api/video-local/abc' } }));
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('pede o endereço do vídeo escolhido e toca por ele', async () => {
    renderizar(<Trechos />);
    const { video } = await videoPronto();
    expect(video.getAttribute('src')).toBe('/api/video-local/abc');
    const [url, opcoes] = fetch.mock.calls[0];
    expect(url).toBe('/api/video-local');
    expect(JSON.parse(opcoes.body)).toEqual({ caminho: 'C:/videos/live.mp4' });
  });

  it('Novo trecho aqui começa no ponto do vídeo, com 30 s, e fica selecionado', async () => {
    renderizar(<Trechos />);
    const { tocarAte } = await videoPronto();
    tocarAte(95);
    fireEvent.click(screen.getByRole('button', { name: /Novo trecho aqui/ }));
    expect(lista.atual).toEqual([{ inicio: '1:35', fim: '2:05' }]);
    expect(screen.getByText('Alterando o trecho 1')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Trecho 1' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('Início aqui e Fim aqui mudam só o trecho selecionado', async () => {
    renderizar(<Trechos inicial={[{ inicio: '0:10', fim: '0:40' }, { inicio: '1:00', fim: '1:30' }]} />);
    const { tocarAte } = await videoPronto();
    expect(screen.getByRole('button', { name: /Início aqui/ }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Trecho 2' }));
    tocarAte(70);
    fireEvent.click(screen.getByRole('button', { name: /Início aqui/ }));
    tocarAte(125.4);
    fireEvent.click(screen.getByRole('button', { name: /Fim aqui/ }));
    expect(lista.atual).toEqual([{ inicio: '0:10', fim: '0:40' }, { inicio: '1:10', fim: '2:05.4' }]);
  });

  it('Ver pula o vídeo para o início do trecho e o seleciona', async () => {
    renderizar(<Trechos inicial={[{ inicio: '0:10', fim: '0:40' }, { inicio: '4:00', fim: '4:30' }]} />);
    const { video } = await videoPronto();
    fireEvent.click(screen.getByRole('button', { name: 'Ver o trecho 2 no vídeo' }));
    expect(video.currentTime).toBe(240);
    expect(screen.getByText('Alterando o trecho 2')).toBeTruthy();
  });

  it('excluir o trecho selecionado tira a seleção', async () => {
    renderizar(<Trechos inicial={[{ inicio: '0:10', fim: '0:40' }]} />);
    await videoPronto();
    fireEvent.click(screen.getByRole('button', { name: 'Trecho 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(lista.atual).toEqual([]);
    expect(screen.getByRole('button', { name: /Início aqui/ }).disabled).toBe(true);
  });

  it('um formato que o player não abre avisa e deixa os campos de tempo', async () => {
    renderizar(<Trechos inicial={[{ inicio: '0:10', fim: '0:40' }]} />);
    fireEvent.error(await screen.findByLabelText('Vídeo para marcar os trechos'));
    expect((await screen.findByRole('alert')).textContent).toMatch(/não abre no player/);
    expect(screen.getByRole('textbox', { name: 'Início do trecho 1' })).toBeTruthy();
  });

  it('vídeo que sumiu do disco mostra a frase do app', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404, json: async () => ({ detail: 'O vídeo não existe mais.' }) })));
    renderizar(<Trechos />);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('O vídeo não existe mais.'));
  });

  it('com link não há player (o VOD abre no site)', () => {
    renderizar(<Trechos modoInput="url" entrada="https://www.twitch.tv/videos/123" />);
    expect(screen.queryByLabelText('Vídeo para marcar os trechos')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});
