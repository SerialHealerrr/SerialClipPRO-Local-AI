// Efeitos da aba ③ do Editar Corte: as mesmas regras do backend (core/efeitos.py), para a tela avisar
// antes do Aplicar, e o que a prévia instantânea faz em cada ponto do vídeo.

export const TEMPO = ['velocidade', 'remover'];
export const CAMERA = ['zoom', 'tremor'];
export const TRANSICAO = ['flash', 'escurecer', 'desfoque'];
/** Desfoque em degraus (raio, parte central da janela), como core/efeitos.DESFOQUE. */
const DESFOQUE = [[5, 1], [8, 0.6], [12, 0.3]];
export const FATORES = [0.5, 1.5, 2, 3, 4];
export const INTENSIDADES = { zoom: ['leve', 'medio', 'forte'], tremor: ['leve', 'forte'] };
export const ZOOM = { leve: 1.15, medio: 1.3, forte: 1.5 };
export const TREMOR = { leve: 10, forte: 24 };
export const DURACAO_MINIMA = 0.3;
export const MAXIMO = 40;
const SOBRA_MINIMA = 1;

/** Tamanho inicial de cada efeito novo, a partir do ponto do player. */
const DURACAO_INICIAL = { velocidade: 3, remover: 1, zoom: 1, tremor: 0.6, flash: 0.4, escurecer: 0.8, desfoque: 0.6 };
const PADRAO = { velocidade: { fator: 2 }, remover: {}, zoom: { intensidade: 'medio' }, tremor: { intensidade: 'forte' },
  flash: {}, escurecer: {}, desfoque: {} };

const arredondar = valor => Math.round(valor * 1000) / 1000;

/** Efeito novo no ponto ``agora``, cabendo no corte; null se não sobra espaço até o fim. */
export function novoEfeito(tipo, agora, inicio, fim) {
  const de = Math.max(inicio, Math.min(agora, fim - DURACAO_MINIMA));
  const ate = Math.min(fim, de + DURACAO_INICIAL[tipo]);
  if (ate - de < DURACAO_MINIMA) return null;
  return { tipo, inicio: arredondar(de), fim: arredondar(ate), ...PADRAO[tipo] };
}

/** Duração que sobra do corte depois de velocidade e remover. */
export function duracaoFinal(efeitos, inicio, fim) {
  let total = fim - inicio;
  for (const e of efeitos) {
    if (!TEMPO.includes(e.tipo)) continue;
    const trecho = Math.max(0, Math.min(e.fim, fim) - Math.max(e.inicio, inicio));
    total -= e.tipo === 'remover' ? trecho : trecho - trecho / e.fator;
  }
  return total;
}

/** O primeiro problema da lista (chave de revisao.efeitos.problemas) e o índice do efeito, ou null. */
export function problemaDosEfeitos(efeitos, inicio, fim) {
  if (efeitos.length > MAXIMO) return { chave: 'muitos', indice: null };
  for (const [i, e] of efeitos.entries()) {
    if (e.fim - e.inicio < DURACAO_MINIMA - 1e-6) return { chave: 'curto', indice: i };
    if (e.inicio < inicio - 0.01 || e.fim > fim + 0.01) return { chave: 'fora', indice: i };
  }
  const tempo = efeitos.map((e, i) => [e, i]).filter(([e]) => TEMPO.includes(e.tipo)).sort(([a], [b]) => a.inicio - b.inicio);
  for (let n = 1; n < tempo.length; n++) {
    if (tempo[n][0].inicio < tempo[n - 1][0].fim - 1e-6) return { chave: 'sobrepostos', indice: tempo[n][1] };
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

/**
 * O que a prévia faz no tempo ``t`` do original: o ritmo do player, para onde pular (num pedaço
 * removido), o zoom da imagem, se ela treme, o brilho das transições (-1 preto a +1 branco) e o desfoque.
 * ``inicio`` e ``fim`` do corte dizem se o Escurecer é fade de entrada, de saída ou um piscar no meio.
 */
export function previaNoTempo(efeitos, t, inicio = -Infinity, fim = Infinity) {
  const dentro = e => t >= e.inicio && t < e.fim;
  const tempo = efeitos.find(e => TEMPO.includes(e.tipo) && dentro(e));
  const zoom = efeitos.filter(e => e.tipo === 'zoom' && dentro(e)).reduce((total, e) => total + ZOOM[e.intensidade] - 1, 1);
  const tremor = efeitos.find(e => e.tipo === 'tremor' && dentro(e));
  return {
    ritmo: tempo?.tipo === 'velocidade' ? tempo.fator : 1,
    pularPara: tempo?.tipo === 'remover' ? tempo.fim : null,
    zoom,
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
  };
}

/** Os efeitos aparados ao intervalo atual do corte (igual a core/efeitos.ajustar): mudar o início ou o fim
 *  na aba ① tira o que ficou de fora, em vez de travar o Aplicar. */
export function ajustarEfeitos(efeitos, inicio, fim) {
  return efeitos.flatMap(e => {
    const de = Math.max(e.inicio, inicio);
    const ate = Math.min(e.fim, fim);
    return ate - de >= DURACAO_MINIMA ? [{ ...e, inicio: de, fim: ate }] : [];
  });
}

/** ``problemaDosEfeitos`` da lista inteira guardada no corte (com efeitos fora do intervalo atual, que ficam
 *  guardados para quando o corte aumentar): confere só os que valem agora, e o índice aponta na lista inteira. */
export function problemaNoIntervalo(efeitos, inicio, fim) {
  if (efeitos.length > MAXIMO) return { chave: 'muitos', indice: null };
  const visiveis = [];
  const indices = [];
  efeitos.forEach((e, i) => {
    const [ajustado] = ajustarEfeitos([e], inicio, fim);
    if (ajustado) { visiveis.push(ajustado); indices.push(i); }
  });
  const problema = problemaDosEfeitos(visiveis, inicio, fim);
  return problema && { ...problema, indice: problema.indice === null ? null : indices[problema.indice] };
}
