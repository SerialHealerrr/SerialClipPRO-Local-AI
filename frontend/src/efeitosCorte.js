// Efeitos da aba ③ do Editar Corte: as mesmas regras do backend (core/efeitos.py), para a tela avisar
// antes do Aplicar, e o que a prévia instantânea faz em cada ponto do vídeo.

export const TEMPO = ['velocidade', 'remover', 'replay', 'congelar'];
export const CAMERA = ['zoom', 'tremor'];
export const TRANSICAO = ['flash', 'escurecer', 'desfoque', 'glitch'];
/** Efeitos de um instante só: o congelar insere a pausa naquele ponto, sem duração no original. */
export const PONTO = ['congelar'];
/** Desfoque em degraus (raio, parte central da janela), como core/efeitos.DESFOQUE. */
const DESFOQUE = [[5, 1], [8, 0.6], [12, 0.3]];
export const FATORES = [0.5, 1.5, 2, 3, 4];
export const SEGUNDOS_CONGELAR = [0.5, 1, 2, 3];
/** Velocidade em rampa, como core/efeitos: pontas de até 1 s, em 4 degraus. */
const RAMPA_MAXIMA = 1;
const DEGRAUS_RAMPA = 4;
export const INTENSIDADES = { zoom: ['leve', 'medio', 'forte'], tremor: ['leve', 'forte'] };
export const ZOOM = { leve: 1.15, medio: 1.3, forte: 1.5 };
export const TREMOR = { leve: 10, forte: 24 };
/** Pontos da grade do Zoom num ponto (% do corte vertical). */
export const PONTOS_ZOOM = [0, 50, 100];
export const DURACAO_MINIMA = 0.3;
/** Curto demais: abaixo do mínimo, com folga para o arredondamento (10,6 − 10,3 dá 0,29999…), como
 *  core/efeitos.curto. Toda comparação com o mínimo passa por aqui. */
export const curto = duracao => duracao < DURACAO_MINIMA - 1e-6;
export const MAXIMO = 40;
const SOBRA_MINIMA = 1;

/** Tamanho inicial de cada efeito novo, a partir do ponto do player. */
const DURACAO_INICIAL = { velocidade: 3, remover: 1, replay: 2, zoom: 1, tremor: 0.6, flash: 0.4, escurecer: 0.8, desfoque: 0.6, glitch: 0.5 };
const PADRAO = { velocidade: { fator: 2 }, remover: {}, replay: { fator: 1 }, congelar: { segundos: 1 }, zoom: { intensidade: 'medio' },
  tremor: { intensidade: 'forte' }, flash: {}, escurecer: {}, desfoque: {}, glitch: {} };

const arredondar = valor => Math.round(valor * 1000) / 1000;
export const ehPonto = efeito => PONTO.includes(efeito.tipo);

/** Itens da biblioteca que são uma forma pronta de outro efeito: a Rampa de velocidade é a Velocidade em
 *  rampa; o Replay lento, o Replay em câmera lenta. Cada um tem o próprio botão, nome e ícone. */
const VARIANTES = { rampa: ['velocidade', { rampa: true }], replayLento: ['replay', { fator: 0.5 }] };
/** Itens do grupo Tempo da biblioteca, na ordem da tela. */
export const BIBLIOTECA_TEMPO = ['velocidade', 'rampa', 'remover', 'replay', 'replayLento', 'congelar'];
/** O item da biblioteca que um efeito salvo representa (nome e ícone na tela). */
export function variante(efeito) {
  if (efeito.tipo === 'velocidade' && efeito.rampa) return 'rampa';
  if (efeito.tipo === 'replay' && efeito.fator !== 1) return 'replayLento';
  return efeito.tipo;
}

/** Efeito novo no ponto ``agora``, cabendo no corte; null se não sobra espaço até o fim. ``tipo`` pode ser um
 *  item da biblioteca (Rampa de velocidade, Replay lento). */
export function novoEfeito(tipo, agora, inicio, fim) {
  if (VARIANTES[tipo]) {
    const [base, extra] = VARIANTES[tipo];
    const efeito = novoEfeito(base, agora, inicio, fim);
    return efeito && { ...efeito, ...extra };
  }
  if (PONTO.includes(tipo)) {
    if (agora >= fim - 0.05) return null;
    const ponto = arredondar(Math.max(inicio, agora));
    return { tipo, inicio: ponto, fim: ponto, ...PADRAO[tipo] };
  }
  const de = Math.max(inicio, Math.min(agora, fim - DURACAO_MINIMA));
  const ate = Math.min(fim, de + DURACAO_INICIAL[tipo]);
  if (curto(ate - de)) return null;
  return { tipo, inicio: arredondar(de), fim: arredondar(ate), ...PADRAO[tipo] };
}

/** Novo começo (``lado`` 'inicio') ou fim ('fim') de um efeito, no ponto ``valor``: dentro do corte, sem deixar
 *  o efeito com menos de DURACAO_MINIMA e, num efeito de tempo, sem entrar no efeito de tempo vizinho (``outros``
 *  é a lista inteira). A borda para no limite em vez de passar dele. Os botões Começa aqui / Termina aqui e o
 *  arrastar das bordas usam esta mesma regra. */
export function limitarBorda(efeito, lado, valor, inicio, fim, outros = []) {
  let [baixo, alto] = [inicio, fim];
  if (TEMPO.includes(efeito.tipo)) {
    for (const outro of outros) {
      if (outro === efeito || !TEMPO.includes(outro.tipo)) continue;
      if (outro.fim <= efeito.inicio + 1e-6) baixo = Math.max(baixo, outro.fim);
      else if (outro.inicio >= efeito.fim - 1e-6) alto = Math.min(alto, outro.inicio);
    }
  }
  if (lado === 'inicio') return arredondar(Math.max(baixo, Math.min(valor, Math.min(efeito.fim, alto) - DURACAO_MINIMA)));
  return arredondar(Math.min(alto, Math.max(valor, Math.max(efeito.inicio, baixo) + DURACAO_MINIMA)));
}

/** O efeito vale no intervalo ``inicio``–``fim`` do corte: aparece na linha do tempo, conta no total e é
 *  conferido. Um efeito curto demais por si (ou invertido) dentro do corte vale também, para a tela mostrar o
 *  problema em vez de sumir com ele. O que ficou curto só por cair em parte fora do corte não vale: fica
 *  guardado para quando o corte aumentar, como em ajustarEfeitos. */
export function noIntervalo(efeito, inicio, fim) {
  if (ehPonto(efeito)) return efeito.inicio >= inicio && efeito.inicio < fim;
  const a = Math.min(efeito.inicio, efeito.fim);
  const b = Math.max(efeito.inicio, efeito.fim);
  if (curto(b - a)) return b >= inicio && a < fim;
  return !curto(Math.min(b, fim) - Math.max(a, inicio));
}

/** Quantos efeitos valem no intervalo atual (veja noIntervalo). */
export const totalNoIntervalo = (efeitos, inicio, fim) => efeitos.filter(e => noIntervalo(e, inicio, fim)).length;

/** Degraus da Velocidade em rampa: [[de, até, fator]], subindo de 1x ao fator e voltando, como core/efeitos. */
export function degrausDaRampa(a, b, fator) {
  const ponta = Math.min(RAMPA_MAXIMA, (b - a) / 3);
  const passo = ponta / DEGRAUS_RAMPA;
  const subida = Array.from({ length: DEGRAUS_RAMPA }, (_, k) => fator ** ((k + 1) / (DEGRAUS_RAMPA + 1)));
  return [
    ...subida.map((f, k) => [a + k * passo, a + (k + 1) * passo, f]),
    [a + ponta, b - ponta, fator],
    ...[...subida].reverse().map((f, k) => [b - ponta + k * passo, b - ponta + (k + 1) * passo, f]),
  ];
}

/** Duração que sobra do corte depois dos efeitos de tempo (velocidade, remover, replay e congelar). */
export function duracaoFinal(efeitos, inicio, fim) {
  let total = fim - inicio;
  for (const e of efeitos) {
    if (!TEMPO.includes(e.tipo)) continue;
    if (e.tipo === 'congelar') { total += e.segundos; continue; }
    const a = Math.max(e.inicio, inicio);
    const b = Math.min(e.fim, fim);
    const trecho = Math.max(0, b - a);
    if (e.tipo === 'remover') total -= trecho;
    else if (e.tipo === 'replay') total += trecho / e.fator;
    else if (e.rampa && trecho > 0) total -= degrausDaRampa(a, b, e.fator).reduce((soma, [de, ate, f]) => soma + (ate - de) - (ate - de) / f, 0);
    else total -= trecho - trecho / e.fator;
  }
  return total;
}

/** Dois efeitos de tempo que se atrapalham: blocos que se cruzam, ou um congelar dentro de um bloco. */
function sobrepostos(um, outro) {
  if (ehPonto(um) && ehPonto(outro)) return false;
  if (ehPonto(um) || ehPonto(outro)) {
    const [ponto, bloco] = ehPonto(um) ? [um, outro] : [outro, um];
    return bloco.inicio + 1e-6 < ponto.inicio && ponto.inicio < bloco.fim - 1e-6;
  }
  return Math.max(um.inicio, outro.inicio) < Math.min(um.fim, outro.fim) - 1e-6;
}

/** O primeiro problema da lista (chave de revisao.efeitos.problemas) e o índice do efeito, ou null. */
export function problemaDosEfeitos(efeitos, inicio, fim) {
  if (efeitos.length > MAXIMO) return { chave: 'muitos', indice: null };
  for (const [i, e] of efeitos.entries()) {
    if (ehPonto(e)) {
      if (e.inicio < inicio - 0.01 || e.inicio >= fim) return { chave: 'fora', indice: i };
      continue;
    }
    if (curto(e.fim - e.inicio)) return { chave: 'curto', indice: i };
    if (e.inicio < inicio - 0.01 || e.fim > fim + 0.01) return { chave: 'fora', indice: i };
  }
  const tempo = efeitos.map((e, i) => [e, i]).filter(([e]) => TEMPO.includes(e.tipo));
  for (let n = 0; n < tempo.length; n++) {
    for (let m = n + 1; m < tempo.length; m++) {
      // Aponta o que começa depois: é ele que "entrou" no outro.
      const [[um, i], [outro, j]] = [tempo[n], tempo[m]];
      if (sobrepostos(um, outro)) return { chave: 'sobrepostos', indice: um.inicio > outro.inicio ? i : j };
    }
  }
  if (duracaoFinal(efeitos, inicio, fim) < SOBRA_MINIMA) return { chave: 'semSobra', indice: null };
  return null;
}

const entre = valor => Math.min(1, Math.max(0, valor));
/** Forma de uma transição no tempo ``t`` (0 a 1), como core/efeitos.filtro_transicoes. */
function formaDaTransicao(e, t, inicio, fim) {
  const d = e.fim - e.inicio;
  if (e.tipo === 'flash') {
    const pico = e.inicio + d * 0.2;
    return Math.min(entre((t - e.inicio) / (pico - e.inicio)), entre((e.fim - t) / (e.fim - pico)));
  }
  if (e.inicio <= inicio + 0.05) return entre((e.fim - t) / d);   // começo do corte: sai do preto
  if (e.fim >= fim - 0.05) return entre((t - e.inicio) / d);       // fim do corte: vai para o preto
  const meio = (e.inicio + e.fim) / 2;
  return Math.min(entre((t - e.inicio) / (meio - e.inicio)), entre((e.fim - t) / (e.fim - meio)));
}

/** Ritmo do player num bloco de Velocidade: o fator, ou o degrau da rampa em que ``t`` cai. */
function ritmoDaVelocidade(e, t) {
  if (!e.rampa) return e.fator;
  const degrau = degrausDaRampa(e.inicio, e.fim, e.fator).find(([de, ate]) => t >= de && t < ate);
  return degrau ? Math.round(degrau[2] * 100) / 100 : e.fator;
}

/**
 * O que a prévia faz no tempo ``t`` do original: o ritmo do player, para onde pular (num pedaço
 * removido), o zoom da imagem e o ponto para onde ele aproxima, se ela treme, o brilho das transições
 * (-1 preto a +1 branco), o desfoque e o glitch. ``inicio`` e ``fim`` do corte dizem se o Escurecer é fade
 * de entrada, de saída ou um piscar no meio. Replay e congelar dependem do que já tocou: a aba cuida deles.
 */
export function previaNoTempo(efeitos, t, inicio = -Infinity, fim = Infinity) {
  const dentro = e => t >= e.inicio && t < e.fim;
  const tempo = efeitos.find(e => (e.tipo === 'velocidade' || e.tipo === 'remover') && dentro(e));
  const zooms = efeitos.filter(e => e.tipo === 'zoom' && dentro(e));
  const tremor = efeitos.find(e => e.tipo === 'tremor' && dentro(e));
  const ponto = zooms.find(e => e.x !== undefined || e.y !== undefined);
  return {
    ritmo: tempo?.tipo === 'velocidade' ? ritmoDaVelocidade(tempo, t) : 1,
    pularPara: tempo?.tipo === 'remover' ? tempo.fim : null,
    zoom: zooms.reduce((total, e) => total + ZOOM[e.intensidade] - 1, 1),
    origem: ponto ? `${ponto.x ?? 50}% ${ponto.y ?? 50}%` : '50% 50%',
    tremor: tremor ? tremor.intensidade : null,
    brilho: Math.max(-1, Math.min(1, efeitos.filter(e => (e.tipo === 'flash' || e.tipo === 'escurecer') && dentro(e))
      .reduce((total, e) => total + (e.tipo === 'flash' ? 1 : -1) * formaDaTransicao(e, t, inicio, fim), 0))),
    desfoque: efeitos.filter(e => e.tipo === 'desfoque' && dentro(e)).reduce((total, e) => {
      const d = e.fim - e.inicio;
      return total + DESFOQUE.reduce((soma, [raio, parte]) => {
        const sobra = d * (1 - parte) / 2;
        return t >= e.inicio + sobra && t <= e.fim - sobra ? soma + raio : soma;
      }, 0);
    }, 0),
    glitch: efeitos.some(e => e.tipo === 'glitch' && dentro(e)),
  };
}

/** Os efeitos aparados ao intervalo atual do corte (igual a core/efeitos.ajustar): mudar o início ou o fim
 *  na aba ① tira o que ficou de fora, em vez de travar o Aplicar. O congelar fica se o instante cabe. */
export function ajustarEfeitos(efeitos, inicio, fim) {
  return efeitos.flatMap(e => {
    if (ehPonto(e)) return e.inicio >= inicio && e.inicio < fim ? [{ ...e }] : [];
    const de = Math.max(e.inicio, inicio);
    const ate = Math.min(e.fim, fim);
    return curto(ate - de) ? [] : [{ ...e, inicio: de, fim: ate }];
  });
}

/** ``problemaDosEfeitos`` da lista inteira guardada no corte (com efeitos fora do intervalo atual, que ficam
 *  guardados para quando o corte aumentar): confere só os que valem agora, e o índice aponta na lista inteira. */
export function problemaNoIntervalo(efeitos, inicio, fim) {
  if (efeitos.length > MAXIMO) return { chave: 'muitos', indice: null };
  const visiveis = [];
  const indices = [];
  efeitos.forEach((e, i) => {
    if (!noIntervalo(e, inicio, fim)) return;
    // Curto por si: vai como está, para a conferência apontar o "curto" (ajustarEfeitos o descartaria).
    const [ajustado] = ajustarEfeitos([e], inicio, fim);
    visiveis.push(ajustado ?? e);
    indices.push(i);
  });
  const problema = problemaDosEfeitos(visiveis, inicio, fim);
  return problema && { ...problema, indice: problema.indice === null ? null : indices[problema.indice] };
}
