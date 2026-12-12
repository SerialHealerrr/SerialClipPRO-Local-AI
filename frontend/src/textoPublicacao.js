// Texto da publicação de um corte (TextoPublicacao.jsx): limites e conversões entre o campo e o que vai salvo.

export const LIMITE_TITULO = 100;
export const LIMITE_DESCRICAO = 500;

/** "#jogo #New World" vira ['jogo', 'NewWorld'] do lado do servidor; aqui só separa por espaço ou vírgula. */
export const listaDeHashtags = texto => texto.split(/[\s,]+/).map(tag => tag.replace(/^#+/, '')).filter(Boolean);
export const textoDeHashtags = lista => lista.map(tag => `#${tag}`).join(' ');
/** O que o Copiar tudo leva: título, descrição e hashtags, separados por uma linha em branco. */
export const textoCompleto = ({ titulo, descricao, hashtags }) =>
  [titulo.trim(), descricao.trim(), textoDeHashtags(listaDeHashtags(hashtags))].filter(Boolean).join('\n\n');
