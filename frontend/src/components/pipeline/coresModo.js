// A cor de cada modo mostra o peso dele: do mais leve (Meus trechos) ao mais pesado (Aprofundado).
// Ela tinge o contorno do card, o tom da página e o botão Iniciar.
export const CORES_MODO = {
  hibrido: { cor: '#e879f9', cor2: '#ec4899', brilho: 'rgba(232,121,249,.5)', tom: 'rgba(232,121,249,.14)' },
  contexto: { cor: '#a855f7', cor2: '#22d3ee', brilho: 'rgba(168,85,247,.55)', tom: 'rgba(168,85,247,.14)' },
  picos: { cor: '#a3e635', cor2: '#22c55e', brilho: 'rgba(163,230,53,.45)', tom: 'rgba(163,230,53,.11)' },
  manual: { cor: '#22d3ee', cor2: '#3b82f6', brilho: 'rgba(34,211,238,.5)', tom: 'rgba(34,211,238,.13)' },
};

/** Variáveis CSS do modo (--cor, --cor2, --brilho) para o card, o carrossel e o Iniciar. */
export function estiloModo(modo) {
  const { cor, cor2, brilho } = CORES_MODO[modo] ?? CORES_MODO.hibrido;
  return { '--cor': cor, '--cor2': cor2, '--brilho': brilho };
}

/** O tom da página do Pipeline: um brilho suave da cor do modo no alto. */
export function tomDaPagina(modo) {
  const { tom } = CORES_MODO[modo] ?? CORES_MODO.hibrido;
  return `radial-gradient(ellipse 90% 55% at 50% 0%, ${tom}, transparent 70%)`;
}
