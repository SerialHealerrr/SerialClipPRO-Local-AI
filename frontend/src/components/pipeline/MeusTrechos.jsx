import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/useI18n';
import { DURACAO_TRECHO, LIMITE_TRECHOS, formatarTempo, lerTempo, linkNoTempo, problemaDoTrecho } from '../../opcoesPipeline';
import { PlayerTrechos } from './PlayerTrechos';

const campo = 'w-24 rounded-lg border bg-[#090612] px-2 py-1.5 font-mono text-sm text-white outline-none focus:ring-2 focus:ring-cyan-400/30';

/** Seleção dos cortes "Eu marco os trechos": no card, quantos trechos há e o botão que abre a lista;
 *  na janela, cada trecho com início e fim digitados (vale para arquivo e link). Com um vídeo do
 *  computador, a janela também mostra o player com a linha do tempo (PlayerTrechos) para marcar
 *  assistindo. Os tempos ficam como texto enquanto a pessoa digita; o Iniciar converte os que estão certos. */
export function MeusTrechos({ entrada, modoInput, trechos, setTrechos, carregando, aberto, setAberto, embutido = false, visivel = false }) {
  const { t } = useI18n();
  const janela = useRef(null);
  const player = useRef(null);
  // Trecho que o Início aqui / Fim aqui do player alteram: o último criado, clicado ou editado.
  const [ativo, setAtivo] = useState(null);
  const comPlayer = modoInput === 'arquivo' && Boolean(entrada?.trim());
  useEffect(() => {
    const dialogo = janela.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);
  const certos = trechos.filter(trecho => !problemaDoTrecho(trecho)).length;
  const comProblema = trechos.length - certos;
  const alterar = (i, chave, valor) => setTrechos(lista => lista.map((trecho, n) => n === i ? { ...trecho, [chave]: valor } : trecho));
  // Tempo digitado num formato aceito volta arrumado ("62:30" vira "1:02:30") ao sair do campo.
  const arrumar = (i, chave) => {
    const segundos = lerTempo(trechos[i][chave]);
    if (segundos !== null) alterar(i, chave, formatarTempo(segundos));
  };
  function incluir(inicio, fim) {
    setAtivo(trechos.length);
    setTrechos(lista => [...lista, { inicio: formatarTempo(inicio), fim: formatarTempo(fim) }]);
  }
  // O novo começa onde o último termina, com 30 s: é o caso comum de marcar em sequência.
  function adicionar() {
    const anterior = lerTempo(trechos.at(-1)?.fim) ?? 0;
    incluir(anterior, anterior + 30);
  }
  const excluir = (i) => {
    setTrechos(lista => lista.filter((_, n) => n !== i));
    setAtivo(atual => atual === null || atual === i ? null : atual > i ? atual - 1 : atual);
  };
  const mostrarPlayer = (embutido ? visivel : aberto) && comPlayer;
  const conteudo = <>
      <h3 id="titulo-meus-trechos" className="text-lg font-bold">{t('pipeline.manual.titulo')}</h3>
      <p className="mt-1 text-sm leading-relaxed text-slate-300">
        {t('pipeline.manual.explicacao', { minimo: DURACAO_TRECHO.minimo, maximo: DURACAO_TRECHO.maximo / 60 })}
        {comPlayer && <> {t('pipeline.manual.player.explicacao')}</>}</p>
      {mostrarPlayer && <PlayerTrechos key={entrada} ref={player} entrada={entrada} trechos={trechos} ativo={ativo} setAtivo={setAtivo}
        marcar={(i, chave, segundos) => alterar(i, chave, formatarTempo(segundos))}
        novoTrecho={trechos.length < LIMITE_TRECHOS ? incluir : null} />}
      {!trechos.length && <p className="mt-4 rounded-lg border border-dashed border-purple-700/70 p-4 text-center text-sm text-slate-400">{t('pipeline.manual.vazio')}</p>}
      <ol className="mt-4 space-y-2">
        {trechos.map((trecho, i) => {
          const problema = problemaDoTrecho(trecho);
          const inicio = lerTempo(trecho.inicio);
          const link = modoInput === 'url' && inicio !== null ? linkNoTempo(entrada, inicio) : null;
          const borda = problema ? 'border-amber-400/70' : 'border-purple-500/60 focus:border-cyan-400';
          const destaque = comPlayer && i === ativo ? ' ring-2 ring-cyan-400/70' : '';
          return <li key={i} data-testid="trecho-manual" onFocus={() => setAtivo(i)}
            className={`rounded-xl border p-3${destaque} ${problema ? 'border-amber-500/50 bg-amber-950/10' : 'border-purple-700/60 bg-[#151024]'}`}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-200">
              <p className="font-bold uppercase tracking-wide text-cyan-300">{t('pipeline.manual.trecho', { numero: i + 1 })}</p>
              <label className="flex items-center gap-1.5">{t('pipeline.manual.inicio')}
                <input type="text" inputMode="decimal" value={trecho.inicio} placeholder="0:00:00" aria-label={t('pipeline.manual.inicioDe', { numero: i + 1 })}
                  onChange={e => alterar(i, 'inicio', e.target.value)} onBlur={() => arrumar(i, 'inicio')} className={`${campo} ${borda}`} /></label>
              <label className="flex items-center gap-1.5">{t('pipeline.manual.fim')}
                <input type="text" inputMode="decimal" value={trecho.fim} placeholder="0:00:30" aria-label={t('pipeline.manual.fimDe', { numero: i + 1 })}
                  onChange={e => alterar(i, 'fim', e.target.value)} onBlur={() => arrumar(i, 'fim')} className={`${campo} ${borda}`} /></label>
              <span className={problema ? 'text-amber-300' : 'text-slate-400'}>{problema
                ? t(`pipeline.manual.problemas.${problema}`, { minimo: DURACAO_TRECHO.minimo, maximo: DURACAO_TRECHO.maximo / 60 })
                : t('pipeline.manual.duracao', { segundos: Math.round((lerTempo(trecho.fim) - inicio) * 10) / 10 })}</span>
              <span className="ml-auto flex items-center gap-2">
                {comPlayer && inicio !== null && <button type="button" onClick={() => { setAtivo(i); player.current?.irPara(inicio); }}
                  aria-label={t('pipeline.manual.player.verDe', { numero: i + 1 })}
                  className="rounded-lg border border-cyan-400/50 px-2 py-1.5 font-semibold text-cyan-200 hover:bg-cyan-950/60 focus-visible:outline-2 focus-visible:outline-cyan-400">
                  ▶ {t('pipeline.manual.player.ver')}</button>}
                {link && <a href={link} target="_blank" rel="noopener noreferrer"
                  className="rounded-lg border border-cyan-400/50 px-2 py-1.5 font-semibold text-cyan-200 hover:bg-cyan-950/60 focus-visible:outline-2 focus-visible:outline-cyan-400">
                  {t('pipeline.manual.abrirNoVod')} ↗</a>}
                <button type="button" onClick={() => excluir(i)}
                  className="rounded-lg border border-rose-400/50 bg-rose-950/60 px-2 py-1.5 font-semibold text-rose-200 hover:bg-rose-900 focus-visible:outline-2 focus-visible:outline-rose-400">
                  {t('pipeline.manual.excluir')}</button>
              </span>
            </div>
          </li>;
        })}
      </ol>
      {trechos.length < LIMITE_TRECHOS && <button type="button" onClick={adicionar}
        className="mt-3 w-full rounded-lg border border-dashed border-cyan-400/70 bg-cyan-950/40 px-4 py-3 text-sm font-semibold text-cyan-200 hover:bg-cyan-900/50 focus-visible:outline-2 focus-visible:outline-cyan-400">
        + {t('pipeline.manual.adicionar')}</button>}
  </>;
  const contagem = <p className="text-xs text-slate-400">{t('pipeline.manual.contagem', { total: trechos.length, maximo: LIMITE_TRECHOS })}</p>;
  // Nas etapas do Pipeline (passo ③), os trechos ficam na própria página, sem janela.
  if (embutido) return <section aria-labelledby="titulo-meus-trechos" className="min-w-0 rounded-2xl border border-[#1b1528] bg-[#0a0712] p-4 shadow-xl">
    {conteudo}
    <div className="mt-3">{contagem}</div>
  </section>;
  return <>
    <div className="mb-4 flex flex-col gap-2 rounded-lg border border-cyan-500/30 bg-cyan-950/10 p-3">
      <p className="text-sm text-slate-300">{t('pipeline.manual.resumo', { total: certos })}
        {comProblema > 0 && <span className="text-amber-300"> · {t('pipeline.manual.resumoProblema', { total: comProblema })}</span>}</p>
      <button type="button" onClick={() => setAberto(true)} disabled={carregando}
        className="w-fit rounded-lg border border-cyan-400/60 bg-cyan-950 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-900 focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-50">
        {t(trechos.length ? 'pipeline.manual.editar' : 'pipeline.manual.marcar')}
      </button>
      <span className="text-xs text-slate-400">{t('pipeline.manual.dicaCard')}</span>
    </div>
    <dialog ref={janela} onCancel={e => { e.preventDefault(); setAberto(false); }} aria-labelledby="titulo-meus-trechos"
      className="m-auto w-[96vw] max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border border-purple-500 bg-[#0e0a1a] p-4 text-white shadow-2xl shadow-purple-950/60 backdrop:bg-black/80 sm:p-6">
      {conteudo}
      <div className="mt-4 flex items-center justify-between gap-3">
        {contagem}
        <button type="button" onClick={() => setAberto(false)}
          className="rounded-lg border border-purple-400/60 bg-purple-600 px-4 py-2 text-sm font-bold hover:bg-purple-500 focus-visible:outline-2 focus-visible:outline-cyan-400">
          {t('pipeline.manual.pronto')}</button>
      </div>
    </dialog>
  </>;
}
