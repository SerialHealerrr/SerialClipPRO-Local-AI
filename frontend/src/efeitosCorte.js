// Efeitos da aba ③ do Editar Corte: as mesmas regras do backend (core/efeitos.py), para a tela avisar
// antes do Aplicar, e o que a prévia instantânea faz em cada ponto do vídeo.

export const TEMPO = ['velocidade', 'remover'];
export const CAMERA = ['zoom', 'tremor'];
export const FATORES = [0.5, 1.5, 2, 3, 4];
export const INTENSIDADES = { zoom: ['leve', 'medio', 'forte'], tremor: ['leve', 'forte'] };
export const ZOOM = { leve: 1.15, medio: 1.3, forte: 1.5 };
export const TREMOR = { leve: 10, forte: 24 };
export const DURACAO_MINIMA = 0.3;
export const MAXIMO = 40;
const SOBRA_MINIMA = 1;

/** Tamanho inicial de cada efeito novo, a partir do ponto do player. */
const DURACAO_INICIAL = { velocidade: 3, remover: 1, zoom: 1, tremor: 0.6 };
const PADRAO = { velocidade: { fator: 2 }, remover: {}, zoom: { intensidade: 'medio' }, tremor: { intensidade: 'forte' } };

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

/**
 * O que a prévia faz no tempo ``t`` do original: o ritmo do player, para onde pular (num pedaço
 * removido), o zoom da imagem e se ela treme.
 */
export function previaNoTempo(efeitos, t) {
  const dentro = e => t >= e.inicio && t < e.fim;
  const tempo = efeitos.find(e => TEMPO.includes(e.tipo) && dentro(e));
  const zoom = efeitos.filter(e => e.tipo === 'zoom' && dentro(e)).reduce((total, e) => total + ZOOM[e.intensidade] - 1, 1);
  const tremor = efeitos.find(e => e.tipo === 'tremor' && dentro(e));
  return {
    ritmo: tempo?.tipo === 'velocidade' ? tempo.fator : 1,
    pularPara: tempo?.tipo === 'remover' ? tempo.fim : null,
    zoom,
    tremor: tremor ? tremor.intensidade : null,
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
