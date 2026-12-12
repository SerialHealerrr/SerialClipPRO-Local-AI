import { useEffect, useRef } from 'react';
import { useI18n } from '../../i18n/useI18n';

const ETAPAS_PIPELINE = ['origem', 'formato', 'analise', 'momentos'];
const NUMEROS = ['①', '②', '③', '④'];

/** Pipeline em etapas (opcional, pelo Ver em etapas): Origem → Formato → Análise → Momentos, um passo por vez, no mesmo estilo
 *  das etapas do Editar Corte. Os passos usam as mesmas peças do painel completo e ficam montados
 *  (só escondidos): trocar de passo não perde o enquadramento ainda não salvo nem o que foi digitado.
 *  ``bloqueio`` diz, por passo, por que ainda não dá para seguir (ou null). */
export function PipelineEmEtapas({ etapa, setEtapa, bloqueio, paineis, painelCompleto }) {
  const { t } = useI18n();
  const indice = ETAPAS_PIPELINE.indexOf(etapa);
  // Cada passo abre do topo (a página rola por dentro: sem isso, o ④ abria onde o ③ parou).
  const raiz = useRef(null);
  const primeira = useRef(true);
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    raiz.current?.scrollIntoView?.({ block: 'start' });
  }, [etapa]);
  // Um passo só abre quando os anteriores estão prontos: não dá para pular a escolha do vídeo.
  const liberada = (i) => ETAPAS_PIPELINE.slice(0, i).every(id => !bloqueio[id]);
  function teclado(evento) {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[evento.key];
    if (!passo) return;
    evento.preventDefault();
    const destino = indice + passo;
    if (destino < 0 || destino >= ETAPAS_PIPELINE.length || !liberada(destino)) return;
    setEtapa(ETAPAS_PIPELINE[destino]);
    document.getElementById(`aba-pipeline-${ETAPAS_PIPELINE[destino]}`)?.focus();
  }
  const proxima = ETAPAS_PIPELINE[indice + 1];
  const anterior = ETAPAS_PIPELINE[indice - 1];
  return <div ref={raiz} className="flex scroll-mt-4 flex-col gap-4">
    <div className="flex flex-wrap items-center gap-2">
      <div role="tablist" aria-label={t('pipeline.etapas.titulo')} onKeyDown={teclado}
        className="grid min-w-0 flex-1 grid-cols-2 gap-1 rounded-xl border border-purple-800/60 bg-[#05070b]/80 p-1 md:grid-cols-4">
        {ETAPAS_PIPELINE.map((id, i) => {
          const ativa = etapa === id;
          const pronta = i < indice && !bloqueio[id];
          return <button key={id} id={`aba-pipeline-${id}`} type="button" role="tab" aria-selected={ativa} aria-controls={`etapa-pipeline-${id}`}
            tabIndex={ativa ? 0 : -1} disabled={!liberada(i)} onClick={() => setEtapa(id)}
            className={`flex items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-bold whitespace-nowrap transition sm:text-sm ${ativa
              ? 'bg-gradient-to-r from-[#9333ea]/40 to-[#00ffff]/25 text-white shadow'
              : 'text-slate-400 hover:bg-[#0e0a1a] hover:text-slate-200 disabled:cursor-not-allowed disabled:text-slate-600 disabled:hover:bg-transparent'}`}>
            <span aria-hidden="true">{NUMEROS[i]}</span>{t(`pipeline.etapas.${id}.aba`)}
            {pronta && <span aria-hidden="true" className="text-[#b3ff33]">✓</span>}
          </button>;
        })}
      </div>
      <button type="button" onClick={painelCompleto} title={t('pipeline.etapas.dicaPainelCompleto')}
        className="shrink-0 rounded-full border border-cyan-400/70 bg-cyan-950/30 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-900/50 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400">
        {t('pipeline.etapas.painelCompleto')}
      </button>
    </div>

    {ETAPAS_PIPELINE.map(id => (
      <div key={id} id={`etapa-pipeline-${id}`} role="tabpanel" aria-labelledby={`aba-pipeline-${id}`}
        className={etapa === id ? 'flex flex-col gap-4' : 'hidden'}>
        {paineis[id]}
      </div>
    ))}

    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1b1528] pt-4">
      {anterior
        ? <button type="button" onClick={() => setEtapa(anterior)}
          className="rounded-xl border border-purple-500/60 px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-purple-950/60 focus-visible:outline-2 focus-visible:outline-cyan-400">
          ← {t('pipeline.etapas.voltar')}</button>
        : <span />}
      {proxima && <div className="flex flex-wrap items-center justify-end gap-3">
        {bloqueio[etapa] && <p role="status" className="text-sm text-amber-300">{bloqueio[etapa]}</p>}
        <button type="button" disabled={Boolean(bloqueio[etapa])} onClick={() => setEtapa(proxima)}
          className="rounded-xl bg-gradient-to-r from-[#9333ea] to-cyan-600 px-5 py-2 text-sm font-bold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:cursor-not-allowed disabled:opacity-40">
          {t('pipeline.etapas.proximo', { numero: NUMEROS[indice + 1], nome: t(`pipeline.etapas.${proxima}.aba`) })} →</button>
      </div>}
    </div>
  </div>;
}

/** Passo ④: o que foi escolhido, com um atalho para voltar a cada passo. */
export function ResumoEtapas({ itens, setEtapa }) {
  const { t } = useI18n();
  return <div className="min-w-0 rounded-2xl border border-[#1b1528] bg-[#0a0712] p-4 shadow-xl">
    <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-200">{t('pipeline.etapas.momentos.resumo')}</h2>
    <dl className="flex flex-col gap-2 text-sm">
      {itens.map(({ etapa, rotulo, valor }) => <div key={rotulo} className="flex items-start gap-3">
        <dt className="w-28 shrink-0 text-slate-400">{rotulo}</dt>
        <dd className="min-w-0 flex-1 truncate text-slate-100" title={valor}>{valor}</dd>
        <button type="button" onClick={() => setEtapa(etapa)}
          className="shrink-0 text-xs font-semibold text-cyan-300 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-400">
          {t('pipeline.etapas.alterar')}</button>
      </div>)}
    </dl>
  </div>;
}
