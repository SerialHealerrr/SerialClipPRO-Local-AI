import { describe, expect, it } from 'vitest';
import { ajustarEfeitos, degrausDaRampa, duracaoFinal, limitarBorda, novoEfeito, previaNoTempo, problemaDosEfeitos,
  problemaNoIntervalo, totalNoIntervalo, variante } from '../src/efeitosCorte';

// Regras dos efeitos da aba ③ (as mesmas de core/efeitos.py) e o que a prévia faz em cada ponto.

describe('efeitos do corte', () => {
  it('efeito novo cabe no corte, a partir do ponto do vídeo', () => {
    expect(novoEfeito('velocidade', 12, 10, 20)).toEqual({ tipo: 'velocidade', inicio: 12, fim: 15, fator: 2 });
    expect(novoEfeito('zoom', 19.5, 10, 20)).toEqual({ tipo: 'zoom', inicio: 19.5, fim: 20, intensidade: 'medio' });
    expect(novoEfeito('remover', 5, 10, 20).inicio).toBe(10);
    expect(novoEfeito('tremor', 20, 10, 20)).toEqual({ tipo: 'tremor', inicio: 19.7, fim: 20, intensidade: 'forte' });
  });

  it('duração final desconta o removido e o acelerado', () => {
    const lista = [{ tipo: 'velocidade', inicio: 12, fim: 16, fator: 2 }, { tipo: 'remover', inicio: 18, fim: 19 },
      { tipo: 'zoom', inicio: 11, fim: 13, intensidade: 'leve' }, { tipo: 'velocidade', inicio: 19, fim: 20, fator: 0.5 }];
    expect(duracaoFinal(lista, 10, 20)).toBeCloseTo(10 - 2 - 1 + 1);
  });

  it('acha o primeiro problema e o efeito dele', () => {
    expect(problemaDosEfeitos([], 10, 20)).toBeNull();
    expect(problemaDosEfeitos([{ tipo: 'zoom', inicio: 12, fim: 12.1, intensidade: 'leve' }], 10, 20)).toEqual({ chave: 'curto', indice: 0 });
    expect(problemaDosEfeitos([{ tipo: 'remover', inicio: 8, fim: 12 }], 10, 20)).toEqual({ chave: 'fora', indice: 0 });
    expect(problemaDosEfeitos([{ tipo: 'remover', inicio: 14, fim: 16 }, { tipo: 'zoom', inicio: 11, fim: 12, intensidade: 'leve' },
      { tipo: 'velocidade', inicio: 12, fim: 15, fator: 2 }], 10, 20)).toEqual({ chave: 'sobrepostos', indice: 0 });
    expect(problemaDosEfeitos([{ tipo: 'remover', inicio: 10, fim: 19.5 }], 10, 20)).toEqual({ chave: 'semSobra', indice: null });
  });

  it('encurtar o corte apara os efeitos e tira os que ficaram de fora', () => {
    expect(ajustarEfeitos([{ tipo: 'zoom', inicio: 8, fim: 12, intensidade: 'leve' }, { tipo: 'remover', inicio: 5, fim: 9.9 },
      { tipo: 'remover', inicio: 19, fim: 25 }], 10, 20)).toEqual([
      { tipo: 'zoom', inicio: 10, fim: 12, intensidade: 'leve' }, { tipo: 'remover', inicio: 19, fim: 20 }]);
  });

  it('prévia: ritmo, pulo do pedaço removido, zoom somado e tremor', () => {
    const lista = [{ tipo: 'velocidade', inicio: 12, fim: 16, fator: 3 }, { tipo: 'remover', inicio: 17, fim: 18 },
      { tipo: 'zoom', inicio: 13, fim: 15, intensidade: 'medio' }, { tipo: 'zoom', inicio: 14, fim: 15, intensidade: 'leve' },
      { tipo: 'tremor', inicio: 14.5, fim: 15, intensidade: 'leve' }];
    expect(previaNoTempo(lista, 11)).toEqual({ ritmo: 1, pularPara: null, zoom: 1, origem: '50% 50%', tremor: null, brilho: 0, desfoque: 0, glitch: false });
    expect(previaNoTempo(lista, 14.6)).toMatchObject({ ritmo: 3, pularPara: null, zoom: expect.closeTo(1.45), tremor: 'leve' });
    expect(previaNoTempo(lista, 17.2).pularPara).toBe(18);
  });

  it('replay, congelar e rampa: duração, regras e prévia', () => {
    const lista = [{ tipo: 'replay', inicio: 12, fim: 14, fator: 0.5 }, { tipo: 'congelar', inicio: 15, fim: 15, segundos: 1 },
      { tipo: 'velocidade', inicio: 16, fim: 19, fator: 2, rampa: true }];
    // Mesmas contas de core/efeitos: replay de 2 s em câmera lenta soma 4 s, a pausa soma 1 s e a rampa acelera menos que a seca.
    const degraus = degrausDaRampa(16, 19, 2);
    expect(degraus).toHaveLength(9);
    expect(degraus[4]).toEqual([17, 18, 2]);
    const rampa = degraus.reduce((soma, [de, ate, f]) => soma + (ate - de) / f, 0);
    expect(duracaoFinal(lista, 10, 20)).toBeCloseTo(10 + 4 + 1 - 3 + rampa);
    expect(problemaDosEfeitos(lista, 10, 20)).toBeNull();
    // Um congelar dentro de um bloco de tempo atrapalha; na ponta do bloco, não.
    expect(problemaDosEfeitos([{ tipo: 'velocidade', inicio: 12, fim: 16, fator: 2 }, { tipo: 'congelar', inicio: 14, fim: 14, segundos: 1 }], 10, 20))
      .toEqual({ chave: 'sobrepostos', indice: 1 });
    expect(problemaDosEfeitos([{ tipo: 'velocidade', inicio: 12, fim: 16, fator: 2 }, { tipo: 'congelar', inicio: 16, fim: 16, segundos: 1 }], 10, 20)).toBeNull();
    expect(problemaDosEfeitos([{ tipo: 'congelar', inicio: 20, fim: 20, segundos: 1 }], 10, 20)).toEqual({ chave: 'fora', indice: 0 });
    // O congelar é um instante: encurtar o corte o mantém se ainda couber.
    expect(ajustarEfeitos([{ tipo: 'congelar', inicio: 12, fim: 12, segundos: 3 }], 11, 13)).toHaveLength(1);
    expect(ajustarEfeitos([{ tipo: 'congelar', inicio: 12, fim: 12, segundos: 3 }], 12.5, 13)).toHaveLength(0);
    expect(novoEfeito('congelar', 13, 10, 20)).toEqual({ tipo: 'congelar', inicio: 13, fim: 13, segundos: 1 });
    expect(novoEfeito('replay', 13, 10, 20)).toEqual({ tipo: 'replay', inicio: 13, fim: 15, fator: 1 });
    expect(novoEfeito('replayLento', 13, 10, 20)).toEqual({ tipo: 'replay', inicio: 13, fim: 15, fator: 0.5 });
    expect(novoEfeito('rampa', 13, 10, 20)).toEqual({ tipo: 'velocidade', inicio: 13, fim: 16, fator: 2, rampa: true });
    expect(['velocidade', 'rampa', 'replay', 'replayLento'].map(tipo => variante(novoEfeito(tipo, 13, 10, 20))))
      .toEqual(['velocidade', 'rampa', 'replay', 'replayLento']);
    // Prévia: a rampa sobe aos poucos, o meio vai no fator cheio; o zoom num canto e o glitch.
    expect(previaNoTempo(lista, 16.1).ritmo).toBeCloseTo(1.15);
    expect(previaNoTempo(lista, 17.5).ritmo).toBe(2);
    expect(previaNoTempo([{ tipo: 'zoom', inicio: 12, fim: 13, intensidade: 'forte', x: 0, y: 100 }], 12.5).origem).toBe('0% 100%');
    expect(previaNoTempo([{ tipo: 'glitch', inicio: 12, fim: 12.5 }], 12.2).glitch).toBe(true);
  });

  it('prévia das transições: flash clareia, escurecer depende de onde está e desfoque sobe até o meio', () => {
    const flash = [{ tipo: 'flash', inicio: 12, fim: 13 }];
    expect(previaNoTempo(flash, 12.2, 10, 20).brilho).toBeCloseTo(1);
    expect(previaNoTempo(flash, 12.6, 10, 20).brilho).toBeCloseTo(0.5);
    const escurecer = [{ tipo: 'escurecer', inicio: 10, fim: 11 }, { tipo: 'escurecer', inicio: 14, fim: 15 }, { tipo: 'escurecer', inicio: 19, fim: 20 }];
    expect(previaNoTempo(escurecer, 10, 10, 20).brilho).toBeCloseTo(-1);     // entra do preto
    expect(previaNoTempo(escurecer, 10.75, 10, 20).brilho).toBeCloseTo(-0.25);
    expect(previaNoTempo(escurecer, 14.5, 10, 20).brilho).toBeCloseTo(-1);   // pisca no meio
    expect(previaNoTempo(escurecer, 14.1, 10, 20).brilho).toBeCloseTo(-0.2);
    expect(previaNoTempo(escurecer, 19.9, 10, 20).brilho).toBeCloseTo(-0.9);  // sai para o preto
    const desfoque = [{ tipo: 'desfoque', inicio: 12, fim: 13 }];
    expect(previaNoTempo(desfoque, 12.05, 10, 20).desfoque).toBe(5);
    expect(previaNoTempo(desfoque, 12.5, 10, 20).desfoque).toBe(25);
    expect(novoEfeito('escurecer', 10, 10, 20)).toEqual({ tipo: 'escurecer', inicio: 10, fim: 10.8 });
  });

  it('Começa aqui e Termina aqui param no mínimo de 0,3 s e no corte, sem inverter o efeito', () => {
    const remover = { tipo: 'remover', inicio: 17.7, fim: 18.7 };
    expect(limitarBorda(remover, 'fim', 17.7, 10, 30)).toBe(18);         // o caso relatado: fim no começo
    expect(limitarBorda(remover, 'fim', 15, 10, 30)).toBe(18);           // antes do começo também para
    expect(limitarBorda(remover, 'inicio', 25, 10, 30)).toBe(18.4);      // começo depois do fim
    expect(limitarBorda(remover, 'inicio', 17, 10, 30)).toBe(17);        // longe do limite, vai onde pediu
    expect(limitarBorda(remover, 'fim', 40, 10, 30)).toBe(30);           // não sai do corte
    expect(limitarBorda(remover, 'inicio', 5, 10, 30)).toBe(10);
  });

  it('um efeito de tempo para na borda do vizinho de tempo; os de imagem e transição passam por cima', () => {
    const efeitos = [{ tipo: 'remover', inicio: 12, fim: 14 }, { tipo: 'velocidade', inicio: 16, fim: 18, fator: 2 },
      { tipo: 'congelar', inicio: 21, fim: 21, segundos: 1 }, { tipo: 'zoom', inicio: 13, fim: 20, intensidade: 'leve' }];
    expect(limitarBorda(efeitos[1], 'inicio', 11, 10, 30, efeitos)).toBe(14);   // não entra no Remover
    expect(limitarBorda(efeitos[1], 'fim', 25, 10, 30, efeitos)).toBe(21);      // nem passa do Congelar
    expect(limitarBorda(efeitos[0], 'fim', 17, 10, 30, efeitos)).toBe(16);
    expect(limitarBorda(efeitos[3], 'fim', 25, 10, 30, efeitos)).toBe(25);      // o zoom pode cruzar os de tempo
  });

  it('efeito curto dentro do corte é apontado e contado, em vez de sumir da conferência', () => {
    // Salvo antes do limite das bordas: a tela aceitava e o servidor recusava no Aplicar.
    const efeitos = [{ tipo: 'remover', inicio: 23.8, fim: 24.8 }, { tipo: 'remover', inicio: 17.7, fim: 17.74 }];
    expect(problemaNoIntervalo(efeitos, 10, 60)).toEqual({ chave: 'curto', indice: 1 });
    expect(totalNoIntervalo(efeitos, 10, 60)).toBe(2);
    const invertido = [{ tipo: 'remover', inicio: 20, fim: 19.5 }];
    expect(problemaNoIntervalo(invertido, 10, 60)).toEqual({ chave: 'curto', indice: 0 });
    // Curto só por cair em parte fora do corte: fica guardado sem travar o Aplicar, e não conta.
    const aparado = [{ tipo: 'zoom', inicio: 8, fim: 10.2, intensidade: 'leve' }];
    expect(problemaNoIntervalo(aparado, 10, 60)).toBeNull();
    expect(totalNoIntervalo(aparado, 10, 60)).toBe(0);
  });

  it('efeito de exatos 0,3 s vale, apesar do arredondamento (10,6 − 10,3 = 0,29999…)', () => {
    const pedaco = [{ tipo: 'remover', inicio: 10.3, fim: 10.6 }];
    expect(totalNoIntervalo(pedaco, 0, 83.1)).toBe(1);
    expect(ajustarEfeitos(pedaco, 0, 83.1)).toEqual(pedaco);
    expect(problemaNoIntervalo(pedaco, 0, 83.1)).toBeNull();
  });
});
