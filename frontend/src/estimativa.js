import { useEffect, useRef, useState } from 'react';
import { apiFetch } from './api';
import { lerTempo, problemaDoTrecho } from './opcoesPipeline';

// Tempo estimado da geração nesta máquina (core/estimativa.py), para o card Estimado do Monitoramento.

/** Minutos para o card: "45 min", "1 h 05". */
const minutos = total => total >= 60 ? `${Math.floor(total / 60)} h ${String(total % 60).padStart(2, '0')}` : `${total} min`;

/** Faixa em segundos virando texto curto: "15–20 min", "~4 min", "< 1 min", "1 h 05 – 1 h 20". */
export function faixaDeTempo({ minimo, maximo }) {
  if (maximo < 60) return '< 1 min';
  const de = Math.max(1, Math.floor(minimo / 60));
  const ate = Math.max(de, Math.ceil(maximo / 60));
  if (de === ate) return `~${minutos(de)}`;
  return ate < 60 ? `${de}–${ate} min` : `${minutos(de)} – ${minutos(ate)}`;
}

/** Um link ainda sem duração (a prévia do estúdio mede) é consultado de novo por este tempo. */
const ESPERA_LINK = 5000;
const TENTATIVAS_LINK = 24;

/**
 * Estimativa para o vídeo e as escolhas atuais, ou null (primeira vez nesta máquina, sem vídeo, ou
 * link cuja duração ainda não chegou). Durante a geração e depois dela fica parada: é a previsão feita
 * no início, para comparar com o Decorrido; volta a ser calculada quando uma escolha muda.
 */
export function useEstimativa({ entrada, modoCuradoria, maxCortes, ignorarInicio, trechos = [], executando }) {
  const [estimativa, setEstimativa] = useState(null);
  const rodando = useRef(executando);
  useEffect(() => { rodando.current = executando; }, [executando]);
  const pedidoTrechos = modoCuradoria === 'manual'
    ? JSON.stringify(trechos.filter(trecho => !problemaDoTrecho(trecho)).map(({ inicio, fim }) => ({ inicio: lerTempo(inicio), fim: lerTempo(fim) })))
    : '[]';
  useEffect(() => {
    const video = entrada?.trim();
    let tentativas = 0;
    let espera;
    let valendo = true;
    const consultar = async () => {
      if (rodando.current) return;
      if (!video) { setEstimativa(null); return; }
      try {
        const resposta = await apiFetch('/estimativa', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entrada: video, modo_curadoria: modoCuradoria, max_cortes: Number(maxCortes) || 1,
            ignorar_inicio_segundos: Number(ignorarInicio) || 0, trechos: JSON.parse(pedidoTrechos) }),
        });
        const { estimativa: valor } = await resposta.json();
        if (!valendo) return;
        setEstimativa(valor);
        // Link sem duração ainda: a prévia do estúdio está medindo; tenta de novo daqui a pouco.
        const link = !/^[a-z]:[\\/]|^\\\\/i.test(video);
        if (!valor && link && modoCuradoria !== 'manual' && ++tentativas < TENTATIVAS_LINK) espera = setTimeout(consultar, ESPERA_LINK);
      } catch { if (valendo) setEstimativa(null); }
    };
    espera = setTimeout(consultar, 600);
    return () => { valendo = false; clearTimeout(espera); };
  }, [entrada, modoCuradoria, maxCortes, ignorarInicio, pedidoTrechos]);
  return estimativa;
}
