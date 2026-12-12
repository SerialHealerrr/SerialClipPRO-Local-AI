// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, screen } from '@testing-library/react';
import { faixaDeTempo, useEstimativa } from '../src/estimativa';
import { PainelMonitoramento } from '../src/components/pipeline/PainelMonitoramento';
import { renderizar, simularNavegador } from './telas';

// Tempo estimado: o segundo contador do Monitoramento vira Estimado quando há histórico nesta máquina.

const STATUS = { status: 'Pronto para iniciar', progresso_pct: 0, tempo_decorrido: '00:00', tempo_total: '04:27', videos: [] };

function Estimativa(props) {
  const valor = useEstimativa(props);
  return <output>{valor ? faixaDeTempo(valor) : 'sem'}</output>;
}

describe('Tempo estimado', () => {
  beforeEach(() => { simularNavegador(); vi.useFakeTimers(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('mostra a faixa em minutos, curta', () => {
    expect(faixaDeTempo({ minimo: 20, maximo: 50 })).toBe('< 1 min');
    expect(faixaDeTempo({ minimo: 190, maximo: 250 })).toBe('3–5 min');
    expect(faixaDeTempo({ minimo: 1105, maximo: 1494 })).toBe('18–25 min');
    expect(faixaDeTempo({ minimo: 61, maximo: 119 })).toBe('1–2 min');
    expect(faixaDeTempo({ minimo: 3700, maximo: 4900 })).toBe('1 h 01 – 1 h 22');
  });

  it('sem histórico fica o Total registrado; com estimativa, o card vira Estimado', () => {
    renderizar(<PainelMonitoramento statusInfo={STATUS} carregando={false} />);
    expect(screen.getByText('Total registrado')).toBeTruthy();
    expect(screen.getByText('04:27')).toBeTruthy();
    cleanup();
    renderizar(<PainelMonitoramento statusInfo={STATUS} carregando={false} estimativa={{ minimo: 1105, maximo: 1494, cortes: 32 }} />);
    expect(screen.queryByText('Total registrado')).toBeNull();
    expect(screen.getByText('Estimado')).toBeTruthy();
    expect(screen.getByText('18–25 min')).toBeTruthy();
    expect(screen.getByText('até 32 cortes')).toBeTruthy();
  });

  it('pede a estimativa com as escolhas atuais e fica parada durante a geração', async () => {
    const pedidos = [];
    vi.stubGlobal('fetch', vi.fn(async (_url, opcoes) => {
      pedidos.push(JSON.parse(opcoes.body));
      return { ok: true, status: 200, json: async () => ({ estimativa: { minimo: 190, maximo: 250, cortes: 8 } }) };
    }));
    const props = { entrada: 'C:/videos/live.mp4', modoCuradoria: 'hibrido', maxCortes: '20', ignorarInicio: '600', executando: false };
    const { rerender } = renderizar(<Estimativa {...props} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(screen.getByText('3–5 min')).toBeTruthy();
    expect(pedidos).toEqual([{ entrada: 'C:/videos/live.mp4', modo_curadoria: 'hibrido', max_cortes: 20, ignorar_inicio_segundos: 600, trechos: [] }]);
    // Gerando: mudar uma escolha não troca a previsão feita no início.
    rerender(<Estimativa {...props} executando />);
    rerender(<Estimativa {...props} executando maxCortes="5" />);
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(pedidos).toHaveLength(1);
  });

  it('um link ainda sem duração é consultado de novo até a prévia medir', async () => {
    let resposta = null;
    const fetch = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ estimativa: resposta }) }));
    vi.stubGlobal('fetch', fetch);
    renderizar(<Estimativa entrada="https://www.twitch.tv/videos/123" modoCuradoria="hibrido" maxCortes="20" ignorarInicio="600" executando={false} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(screen.getByText('sem')).toBeTruthy();
    resposta = { minimo: 1105, maximo: 1494, cortes: 20 };
    await act(async () => { await vi.advanceTimersByTimeAsync(5100); });
    expect(screen.getByText('18–25 min')).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
