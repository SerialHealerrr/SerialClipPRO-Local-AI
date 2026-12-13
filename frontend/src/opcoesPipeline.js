// Opções e limites do pipeline, iguais aos do backend (api/models.py, PipelineRequest): a tela e as
// escolhas lembradas usam a mesma regra que o Iniciar vai conferir.
export const IDIOMAS_LIVE = ['pt', 'en', 'es', 'fr', 'de', 'it', 'ja', 'ko', 'auto'];
export const MODOS_CURADORIA = ['hibrido', 'contexto', 'picos', 'manual'];
export const ORIGENS = ['arquivo', 'url'];
export const PLATAFORMAS_LINK = ['youtube', 'twitch', 'kick'];
export const LIMITE_CORTES = { minimo: 1, maximo: 50, padrao: 50 };
export const LIMITE_AMOSTRAS = { minimo: 10, maximo: 80, padrao: 40 };
export const TAMANHO_TEXTO = 500;
// Trechos marcados à mão (Seleção dos cortes: Eu marco os trechos), como TrechoManual no backend.
export const DURACAO_TRECHO = { minimo: 3, maximo: 180 };
export const LIMITE_TRECHOS = 50;
// Juntar os trechos num vídeo só (core/montagem.py): vídeos diferentes e duração total da montagem.
export const LIMITE_VIDEOS_MONTAGEM = 5;
export const DURACAO_MONTAGEM = 180;

/** Segundos de um tempo digitado: "1:02:30", "62:30", "45" ou "45,5"; null se não é um tempo. */
export function lerTempo(texto) {
  const limpo = String(texto ?? '').trim().replace(',', '.');
  if (!/^\d+(:\d{1,2}){0,2}(\.\d+)?$/.test(limpo)) return null;
  const partes = limpo.split(':').map(Number);
  if (partes.slice(1).some(parte => parte >= 60)) return null;
  return partes.reduce((total, parte) => total * 60 + parte, 0);
}

/** "1:02:30" ou "2:30" (com décimos, se houver). */
export function formatarTempo(segundos) {
  const total = Math.max(0, Math.round(segundos * 10) / 10);
  const horas = Math.floor(total / 3600);
  const minutos = Math.floor(total % 3600 / 60);
  const resto = total % 60;
  const seg = (Number.isInteger(resto) ? String(resto) : resto.toFixed(1)).padStart(Number.isInteger(resto) ? 2 : 4, '0');
  return horas ? `${horas}:${String(minutos).padStart(2, '0')}:${seg}` : `${minutos}:${seg}`;
}

/** Problema de um trecho digitado ('formato', 'ordem', 'curto', 'longo') ou null se está certo. */
export function problemaDoTrecho({ inicio, fim }) {
  const a = lerTempo(inicio), b = lerTempo(fim);
  if (a === null || b === null) return 'formato';
  if (b <= a) return 'ordem';
  if (b - a < DURACAO_TRECHO.minimo) return 'curto';
  if (b - a > DURACAO_TRECHO.maximo) return 'longo';
  return null;
}

/** Soma dos trechos certos, em segundos: a duração da montagem quando eles são juntados. */
export function duracaoDosTrechos(trechos) {
  return trechos.filter(trecho => !problemaDoTrecho(trecho))
    .reduce((total, { inicio, fim }) => total + lerTempo(fim) - lerTempo(inicio), 0);
}

/** Os trechos no formato do pedido ({inicio, fim} em segundos, e a fonte quando juntados), ou o motivo
 *  de não poder iniciar: 'semTrechos' (lista vazia), 'corrija' (algum com problema), 'outroVideo'
 *  (trecho de outro vídeo sem juntar) ou 'longaDemais' (montagem acima do limite). */
export function trechosDoPedido(trechos, juntar = false) {
  if (!trechos.length) return { erro: 'semTrechos' };
  if (trechos.some(problemaDoTrecho)) return { erro: 'corrija' };
  if (!juntar && trechos.some(trecho => trecho.fonte)) return { erro: 'outroVideo' };
  if (juntar && duracaoDosTrechos(trechos) > DURACAO_MONTAGEM + .01) return { erro: 'longaDemais' };
  return { trechos: trechos.map(({ inicio, fim, fonte }) => ({ inicio: lerTempo(inicio), fim: lerTempo(fim), ...(juntar && fonte && { fonte }) })) };
}

/** O link da VOD já no ponto do trecho, para conferir no navegador; null se a plataforma não aceita. */
export function linkNoTempo(entrada, segundos) {
  const plataforma = plataformaDoLink(entrada);
  if (!['youtube', 'twitch'].includes(plataforma)) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(entrada.trim()) ? entrada.trim() : `https://${entrada.trim()}`);
    const s = Math.floor(segundos);
    url.searchParams.set('t', plataforma === 'youtube' ? `${s}s`
      : `${Math.floor(s / 3600)}h${Math.floor(s % 3600 / 60)}m${s % 60}s`);
    return url.toString();
  } catch { return null; }
}

// Domínios de cada plataforma, iguais aos do backend (core/plataformas.py); os subdomínios contam junto.
const DOMINIOS = { youtube: ['youtube.com', 'youtu.be'], twitch: ['twitch.tv'], kick: ['kick.com'] };

function hostDoLink(texto) {
  try { return new URL(texto).hostname.toLowerCase(); } catch { return ''; }
}

// A plataforma de um link colado pelo endereço do site, nunca por um pedaço do texto; undefined se não é de nenhuma.
// Um link sem "https://" (como "youtube.com/watch?v=...") também é reconhecido: o backend completa o endereço.
export function plataformaDoLink(texto) {
  const limpo = String(texto ?? '').trim().replace(/^["']+|["']+$/g, '').trim();
  if (!limpo) return undefined;
  const host = /^[a-z][a-z0-9+.-]*:\/\//i.test(limpo) ? hostDoLink(limpo) : hostDoLink(`https://${limpo}`);
  return PLATAFORMAS_LINK.find(id => DOMINIOS[id].some(dominio => host === dominio || host.endsWith(`.${dominio}`)));
}
