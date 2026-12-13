import { describe, expect, it } from 'vitest';
import { duracaoDosTrechos, formatarTempo, lerTempo, linkNoTempo, problemaDoTrecho, trechosDoPedido } from '../src/opcoesPipeline';

// "Eu marco os trechos": os tempos digitados, as regras de cada trecho e o pedido do Iniciar.

describe('Trechos manuais', () => {
  it('lê os tempos como a pessoa escreve e recusa o que não é tempo', () => {
    expect([lerTempo('1:02:30'), lerTempo('62:30'), lerTempo(' 45 '), lerTempo('45,5'), lerTempo('0:07.5')])
      .toEqual([3750, 3750, 45, 45.5, 7.5]);
    for (const errado of ['', 'abc', '1:75', '1:2:3:4', '-5', '1h']) expect(lerTempo(errado)).toBeNull();
  });

  it('escreve os tempos arrumados', () => {
    expect([formatarTempo(3750), formatarTempo(90), formatarTempo(5), formatarTempo(65.5)])
      .toEqual(['1:02:30', '1:30', '0:05', '1:05.5']);
  });

  it('aponta o problema de cada trecho', () => {
    expect(problemaDoTrecho({ inicio: '1:00', fim: '1:30' })).toBeNull();
    expect(problemaDoTrecho({ inicio: 'x', fim: '1:30' })).toBe('formato');
    expect(problemaDoTrecho({ inicio: '1:30', fim: '1:00' })).toBe('ordem');
    expect(problemaDoTrecho({ inicio: '1:00', fim: '1:02' })).toBe('curto');
    expect(problemaDoTrecho({ inicio: '0:00', fim: '3:01' })).toBe('longo');
  });

  it('o Iniciar só leva trechos certos, em segundos', () => {
    expect(trechosDoPedido([])).toEqual({ erro: 'semTrechos' });
    expect(trechosDoPedido([{ inicio: '1:00', fim: '1:30' }, { inicio: '2:00', fim: '1:00' }])).toEqual({ erro: 'corrija' });
    expect(trechosDoPedido([{ inicio: '1:02:30', fim: '1:03:10' }])).toEqual({ trechos: [{ inicio: 3750, fim: 3790 }] });
  });

  it('juntar: o pedido leva a fonte de cada trecho, na ordem da lista, e confere o total', () => {
    const lista = [{ inicio: '2:00', fim: '2:10' }, { inicio: '0:05', fim: '0:20', fonte: 'C:/v/b.mp4' }];
    expect(duracaoDosTrechos([...lista, { inicio: '5:00', fim: '4:00' }])).toBe(25);
    expect(trechosDoPedido(lista, true)).toEqual({ trechos: [{ inicio: 120, fim: 130 }, { inicio: 5, fim: 20, fonte: 'C:/v/b.mp4' }] });
    // Trecho de outro vídeo sem juntar não sai; montagem acima de 3 min também não.
    expect(trechosDoPedido(lista)).toEqual({ erro: 'outroVideo' });
    expect(trechosDoPedido([{ inicio: '0:00', fim: '2:00' }, { inicio: '3:00', fim: '4:30' }], true)).toEqual({ erro: 'longaDemais' });
    expect(trechosDoPedido([{ inicio: '0:00', fim: '2:00' }, { inicio: '3:00', fim: '4:30' }])).toEqual(
      { trechos: [{ inicio: 0, fim: 120 }, { inicio: 180, fim: 270 }] });
  });

  it('o link abre a VOD no ponto do trecho, no formato de cada plataforma', () => {
    expect(linkNoTempo('https://www.twitch.tv/videos/123', 3750)).toBe('https://www.twitch.tv/videos/123?t=1h2m30s');
    expect(linkNoTempo('https://www.youtube.com/watch?v=abc&t=10s', 90.7)).toBe('https://www.youtube.com/watch?v=abc&t=90s');
    expect(linkNoTempo('youtu.be/abc', 5)).toBe('https://youtu.be/abc?t=5s');
    expect(linkNoTempo('https://kick.com/canal/videos/x', 5)).toBeNull();
    expect(linkNoTempo('C:/videos/tour.mp4', 5)).toBeNull();
  });
});
