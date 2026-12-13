// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useEffect, useState } from 'react';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { MeusTrechos } from '../src/components/pipeline/MeusTrechos';
import { fetchFalso, renderizar, simularNavegador } from './telas';

// Eu marco os trechos com um vídeo do computador: o player com a linha do tempo marca os tempos assistindo.

const lista = { atual: [] };
const montagem = { videos: [] };
function Montagem({ inicial = [], videosIniciais = [] }) {
  const [trechos, setTrechos] = useState(inicial);
  const [juntar, setJuntar] = useState(false);
  const [videos, setVideos] = useState(videosIniciais);
  useEffect(() => { lista.atual = trechos; montagem.videos = videos; }, [trechos, videos]);
  return <MeusTrechos entrada="C:/videos/sala.mp4" modoInput="arquivo" trechos={trechos} setTrechos={setTrechos}
    carregando={false} aberto setAberto={() => {}} juntar={juntar} setJuntar={setJuntar} videos={videos} setVideos={setVideos} />;
}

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
  Object.defineProperty(video, 'videoWidth', { configurable: true, value: 1920 });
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

  it('formato que o player não abre: prepara a cópia leve e passa a tocar por ela', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let chamadas = 0;
    vi.stubGlobal('fetch', fetchFalso({
      '/video-local': { url: '/api/video-local/abc' },
      // O POST começa a cópia; o GET seguinte já a encontra pronta.
      '/video-local/abc/copia': () => (++chamadas === 1 ? { estado: 'gerando', progresso: 0 }
        : { estado: 'pronta', progresso: 100, url: '/api/video-local/copia1' }),
    }));
    renderizar(<Trechos inicial={[{ inicio: '0:10', fim: '0:40' }]} />);
    fireEvent.error(await screen.findByLabelText('Vídeo para marcar os trechos'));
    fireEvent.click(await screen.findByRole('button', { name: 'Preparar cópia para o player' }));
    expect((await screen.findByText(/Preparando a cópia para o player/)).textContent).toMatch(/0%/);
    expect(screen.getByRole('textbox', { name: 'Início do trecho 1' })).toBeTruthy();
    await vi.advanceTimersByTimeAsync(1100);
    await waitFor(() => expect(screen.getByLabelText('Vídeo para marcar os trechos').getAttribute('src')).toBe('/api/video-local/copia1'));
    const [url, opcoes] = fetch.mock.calls[1];
    expect(url).toBe('/api/video-local/abc/copia');
    expect(opcoes.method).toBe('POST');
    vi.useRealTimers();
  });

  it('vídeo que abre só com som (codec sem imagem no player) também oferece a cópia', async () => {
    renderizar(<Trechos />);
    const video = await screen.findByLabelText('Vídeo para marcar os trechos');
    Object.defineProperty(video, 'duration', { configurable: true, value: 60 });
    fireEvent.loadedMetadata(video);
    expect(await screen.findByRole('button', { name: 'Preparar cópia para o player' })).toBeTruthy();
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

describe('Juntar os trechos num vídeo só', () => {
  beforeEach(() => {
    simularNavegador();
    vi.stubGlobal('fetch', fetchFalso({
      '/video-local': { url: '/api/video-local/abc' },
      '/selecionar-video': { caminho: 'C:/videos/cozinha.mp4' },
    }));
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const chave = () => screen.getByRole('switch', { name: 'Juntar os trechos num vídeo só' });
  const pedidosDoPlayer = () => fetch.mock.calls.filter(([url]) => url.endsWith('/video-local')).map(([, o]) => JSON.parse(o.body).caminho);

  it('vem desligada; ligada, mostra os vídeos, a ordem e a duração da montagem', async () => {
    renderizar(<Montagem inicial={[{ inicio: '0:10', fim: '0:40' }, { inicio: '1:00', fim: '1:15' }]} />);
    expect(chave().getAttribute('aria-checked')).toBe('false');
    expect(screen.queryByRole('button', { name: 'Subir o trecho 2' })).toBeNull();
    expect(screen.queryByTestId('duracao-montagem')).toBeNull();
    fireEvent.click(chave());
    expect(screen.getByRole('button', { name: /Vídeo 1 · sala\.mp4/ }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('duracao-montagem').textContent).toMatch(/Duração da montagem: 0:45/);
    fireEvent.click(screen.getByRole('button', { name: 'Subir o trecho 2' }));
    expect(lista.atual).toEqual([{ inicio: '1:00', fim: '1:15' }, { inicio: '0:10', fim: '0:40' }]);
    expect(screen.getByRole('button', { name: 'Subir o trecho 1' }).disabled).toBe(true);
  });

  it('outro vídeo abre no player e os trechos novos ficam com ele', async () => {
    renderizar(<Montagem inicial={[{ inicio: '0:10', fim: '0:40' }]} />);
    fireEvent.click(chave());
    fireEvent.click(screen.getByRole('button', { name: /Adicionar outro vídeo/ }));
    await waitFor(() => expect(montagem.videos).toEqual(['C:/videos/cozinha.mp4']));
    await waitFor(() => expect(pedidosDoPlayer().at(-1)).toBe('C:/videos/cozinha.mp4'));
    const { tocarAte } = await videoPronto(120);
    // A barra deste vídeo não mostra o trecho 1 (é da sala).
    expect(screen.queryByRole('button', { name: 'Trecho 1' })).toBeNull();
    tocarAte(30);
    fireEvent.click(screen.getByRole('button', { name: /Novo trecho aqui/ }));
    expect(lista.atual[1]).toEqual({ inicio: '0:30', fim: '1:00', fonte: 'C:/videos/cozinha.mp4' });
    expect(screen.getAllByText('Vídeo 2').length).toBeGreaterThan(0);
  });

  it('Ver num trecho de outro vídeo troca o player e abre no início dele', async () => {
    renderizar(<Montagem videosIniciais={['C:/videos/cozinha.mp4']}
      inicial={[{ inicio: '0:10', fim: '0:40' }, { inicio: '1:05', fim: '1:20', fonte: 'C:/videos/cozinha.mp4' }]} />);
    fireEvent.click(chave());
    await videoPronto();
    fireEvent.click(screen.getByRole('button', { name: 'Ver o trecho 2 no vídeo' }));
    await waitFor(() => expect(pedidosDoPlayer().at(-1)).toBe('C:/videos/cozinha.mp4'));
    const { video } = await videoPronto(120);
    expect(video.currentTime).toBe(65);
    expect(screen.getByRole('button', { name: /Vídeo 2 · cozinha\.mp4/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('tirar um vídeo leva junto os trechos dele', async () => {
    renderizar(<Montagem videosIniciais={['C:/videos/cozinha.mp4']}
      inicial={[{ inicio: '0:10', fim: '0:40' }, { inicio: '1:05', fim: '1:20', fonte: 'C:/videos/cozinha.mp4' }]} />);
    fireEvent.click(chave());
    fireEvent.click(screen.getByRole('button', { name: 'Tirar o vídeo 2 da montagem (e os 1 trecho(s) dele)' }));
    expect(lista.atual).toEqual([{ inicio: '0:10', fim: '0:40' }]);
    expect(montagem.videos).toEqual([]);
  });

  it('desligada, trecho de outro vídeo fica marcado para arrumar', () => {
    renderizar(<Montagem videosIniciais={['C:/videos/cozinha.mp4']}
      inicial={[{ inicio: '1:05', fim: '1:20', fonte: 'C:/videos/cozinha.mp4' }]} />);
    expect(screen.getByText(/É de outro vídeo/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ver o trecho 1 no vídeo' })).toBeNull();
  });
});
