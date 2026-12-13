import { idiomaAtual, traduzir } from './i18n/traduzir';

// Same-origin in production; Vite proxies these routes during development.
export const API_BASE_URL = (import.meta.env.VITE_APP_API_BASE_URL || '/api').replace(/\/$/, '');
export const MEDIA_BASE_URL = API_BASE_URL.replace(/\/api$/, '');

const t = (chave, variaveis) => traduzir(idiomaAtual(), chave, variaveis);

// Frase da validação do backend (pydantic) sem o prefixo técnico: "Value error, A área sai do vídeo." vira só a frase.
export function fraseDaValidacao(item) {
  return String(item?.msg ?? '').replace(/^(Value|Assertion) error,\s*/i, '');
}

/**
 * fetch da API com erros que qualquer pessoa entende: a frase do backend quando houver, e frases
 * próprias para o app que não responde ou para uma resposta sem explicação.
 */
export async function apiFetch(path, options) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch (erro) {
    // Cancelado por quem pediu: segue como está, para quem chamou reconhecer.
    if (erro?.name === 'AbortError') throw erro;
    throw new Error(t('api.semConexao'), { cause: erro });
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const detail = Array.isArray(data.detail)
      ? data.detail.map(fraseDaValidacao).filter(Boolean).join('; ')
      : data.detail;
    throw new Error(detail || t('api.erroHttp', { status: response.status }));
  }
  return response;
}

/** Abre a janela de escolher um vídeo do computador; devolve o caminho, ou null se a pessoa desistiu. */
export async function escolherVideo() {
  const resultado = window.pywebview?.api?.selecionar_video
    ? await window.pywebview.api.selecionar_video()
    : await (await apiFetch('/selecionar-video', { method: 'POST' })).json();
  return resultado?.caminho || null;
}
