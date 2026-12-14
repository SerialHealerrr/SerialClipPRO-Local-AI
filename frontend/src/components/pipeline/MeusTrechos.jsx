import { useEffect, useRef, useState } from 'react';
import { escolherVideo } from '../../api';
import { useI18n } from '../../i18n/useI18n';
import { DURACAO_MONTAGEM, DURACAO_TRECHO, LIMITE_TRECHOS, LIMITE_VIDEOS_MONTAGEM, duracaoDosTrechos, formatarTempo, lerTempo,
  linkNoTempo, problemaDoTrecho } from '../../opcoesPipeline';
import { PlayerTrechos } from './PlayerTrechos';

const nomeDoArquivo = caminho => caminho.split(/[\\/]/).pop();
const seta = 'rounded-md border border-purple-400/50 px-1.5 py-1 font-bold text-purple-100 hover:bg-purple-900/60 focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-30';

const campo = 'w-24 rounded-lg border bg-[#090612] px-2 py-1.5 font-mono text-sm text-white outline-none focus:ring-2 focus:ring-cyan-400/30';

/** Seleção dos cortes "Eu marco os trechos": no card, quantos trechos há e o botão que abre a lista;
 *  na janela, cada trecho com início e fim digitados (vale para arquivo e link). Com um vídeo do
 *  computador, a janela também mostra o player com a linha do tempo (PlayerTrechos) para marcar
 *  assistindo. Os tempos ficam como texto enquanto a pessoa digita; o Iniciar converte os que estão certos. */
export function MeusTrechos({ entrada, modoInput, trechos, setTrechos, carregando, aberto, setAberto, embutido = false, visivel = false,
  juntar = false, setJuntar, videos = [], setVideos }) {
  const { t } = useI18n();
  const janela = useRef(null);
  const player = useRef(null);
  // Trecho que o Início aqui / Fim aqui do player alteram: o último criado, clicado ou editado.
  const [ativo, setAtivo] = useState(null);
  // Juntar: o vídeo aberto no player (null = o principal), o ponto para abrir nele e a escolha de outro vídeo.
  const [videoAberto, setVideoAberto] = useState(null);
  const [abrirEm, setAbrirEm] = useState(null);
  const [escolhendo, setEscolhendo] = useState(false);
  const [avisoVideo, setAvisoVideo] = useState(null);
  const comPlayer = modoInput === 'arquivo' && Boolean(entrada?.trim());
  const comMontagem = comPlayer && Boolean(setJuntar);
  const todosVideos = [entrada, ...videos];
  const noPlayer = juntar && videoAberto && videos.includes(videoAberto) ? videoAberto : entrada;
  const fonteDe = trecho => trecho.fonte || entrada;
  const numeroDoVideo = caminho => todosVideos.indexOf(caminho) + 1;
  const problemaNaLista = trecho => problemaDoTrecho(trecho) || (!juntar && trecho.fonte ? 'outroVideo' : null);
  const totalMontagem = duracaoDosTrechos(trechos);
  useEffect(() => {
    const dialogo = janela.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);
  const certos = trechos.filter(trecho => !problemaNaLista(trecho)).length;
  const comProblema = trechos.length - certos;
  const alterar = (i, chave, valor) => setTrechos(lista => lista.map((trecho, n) => n === i ? { ...trecho, [chave]: valor } : trecho));
  // Tempo digitado num formato aceito volta arrumado ("62:30" vira "1:02:30") ao sair do campo.
  const arrumar = (i, chave) => {
    const segundos = lerTempo(trechos[i][chave]);
    if (segundos !== null) alterar(i, chave, formatarTempo(segundos));
  };
  // O trecho novo é do vídeo aberto no player (com juntar, pode ser outro vídeo do computador).
  function incluir(inicio, fim) {
    setAtivo(trechos.length);
    setTrechos(lista => [...lista, { inicio: formatarTempo(inicio), fim: formatarTempo(fim), ...(noPlayer !== entrada && { fonte: noPlayer }) }]);
  }
  // O novo começa onde o último do mesmo vídeo termina, com 30 s: é o caso comum de marcar em sequência.
  function adicionar() {
    const anterior = lerTempo(trechos.findLast(trecho => fonteDe(trecho) === noPlayer)?.fim) ?? 0;
    incluir(anterior, anterior + 30);
  }
  const excluir = (i) => {
    setTrechos(lista => lista.filter((_, n) => n !== i));
    setAtivo(atual => atual === null || atual === i ? null : atual > i ? atual - 1 : atual);
  };
  // Juntar: a ordem da lista é a ordem da montagem.
  const mover = (i, passo) => {
    const destino = i + passo;
    setTrechos(lista => {
      const nova = [...lista];
      [nova[i], nova[destino]] = [nova[destino], nova[i]];
      return nova;
    });
    setAtivo(atual => atual === i ? destino : atual === destino ? i : atual);
  };
  // Ver um trecho de outro vídeo troca o vídeo do player e abre no início do trecho.
  const ver = (i, inicio) => {
    setAtivo(i);
    const fonte = fonteDe(trechos[i]);
    if (fonte === noPlayer) player.current?.irPara(inicio);
    else { setVideoAberto(fonte === entrada ? null : fonte); setAbrirEm(inicio); }
  };
  const abrirVideo = caminho => { setVideoAberto(caminho === entrada ? null : caminho); setAbrirEm(null); };
  async function adicionarVideo() {
    if (escolhendo) return;
    setEscolhendo(true);
    setAvisoVideo(null);
    try {
      const caminho = await escolherVideo();
      if (!caminho) return;
      if (!todosVideos.includes(caminho)) setVideos(lista => [...lista, caminho]);
      abrirVideo(caminho);
    } catch (erro) {
      setAvisoVideo(t('pipeline.erroSelecionar', { erro: erro.message }));
    } finally {
      setEscolhendo(false);
    }
  }
  // Tirar um vídeo da montagem leva junto os trechos dele (o botão diz quantos).
  const tirarVideo = caminho => {
    setVideos(lista => lista.filter(video => video !== caminho));
    setTrechos(lista => lista.filter(trecho => trecho.fonte !== caminho));
    setAtivo(null);
    if (noPlayer === caminho) abrirVideo(entrada);
  };
  const mostrarPlayer = (embutido ? visivel : aberto) && comPlayer;
  const conteudo = <>
      <div className="flex items-center gap-2">
        <h3 id="titulo-meus-trechos" className="text-lg font-bold">{t('pipeline.manual.titulo')}</h3>
        {/* Na janela, ela fecha antes: o Como Usar abre na página por trás. */}
        <button type="button" onClick={() => { if (!embutido) setAberto(false); window.dispatchEvent(new CustomEvent('clippro:como-usar', { detail: 'trechos' })); }}
          className="rounded-full border border-cyan-400/50 px-2 py-0.5 text-[11px] font-bold text-cyan-300 hover:bg-cyan-950/40 focus-visible:outline-2 focus-visible:outline-cyan-400">
          ? {t('estudio.comoFuncionaPodcast')}</button>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-slate-300">
        {t('pipeline.manual.explicacao', { minimo: DURACAO_TRECHO.minimo, maximo: DURACAO_TRECHO.maximo / 60 })}
        {comPlayer && <> {t('pipeline.manual.player.explicacao')}</>}</p>
      {comMontagem && <div className="mt-3 flex flex-col gap-2 rounded-xl border border-purple-700/60 bg-[#151024] p-3">
        <button type="button" role="switch" aria-checked={juntar} onClick={() => setJuntar(!juntar)}
          className="flex items-center gap-2 self-start text-sm font-semibold text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-400">
          <span aria-hidden="true" className={`relative inline-block h-5 w-9 shrink-0 rounded-full border transition ${juntar ? 'border-cyan-400 bg-cyan-500/40' : 'border-slate-600 bg-slate-800'}`}>
            <span className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white transition-all ${juntar ? 'left-[18px]' : 'left-0.5'}`} />
          </span>
          {t('pipeline.manual.juntar.chave')}
        </button>
        <p className="text-xs leading-relaxed text-slate-400">{juntar
          ? t('pipeline.manual.juntar.ligado', { maximo: LIMITE_VIDEOS_MONTAGEM })
          : t('pipeline.manual.juntar.desligado')}</p>
        {juntar && <div role="group" aria-label={t('pipeline.manual.juntar.videos')} className="flex flex-wrap items-center gap-2">
          {todosVideos.map((caminho, n) => {
            const doVideo = trechos.filter(trecho => trecho.fonte === caminho).length;
            const aberto = caminho === noPlayer;
            return <span key={caminho} className={`flex max-w-full items-center overflow-hidden rounded-lg border text-xs ${aberto ? 'border-cyan-300 bg-cyan-950/70 text-cyan-50' : 'border-purple-500/60 bg-[#0e0a1a] text-slate-200'}`}>
              <button type="button" aria-pressed={aberto} onClick={() => abrirVideo(caminho)} title={caminho}
                className="min-w-0 truncate px-2.5 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-cyan-400">
                <span className="font-bold">{t('pipeline.manual.juntar.video', { numero: n + 1 })}</span> · {nomeDoArquivo(caminho)}</button>
              {n > 0 && <button type="button" onClick={() => tirarVideo(caminho)}
                aria-label={doVideo ? t('pipeline.manual.juntar.tirarVideoComTrechos', { numero: n + 1, total: doVideo }) : t('pipeline.manual.juntar.tirarVideo', { numero: n + 1 })}
                title={doVideo ? t('pipeline.manual.juntar.tirarVideoComTrechos', { numero: n + 1, total: doVideo }) : t('pipeline.manual.juntar.tirarVideo', { numero: n + 1 })}
                className="border-l border-purple-500/40 px-2 py-1.5 font-bold text-rose-200 hover:bg-rose-950/60 focus-visible:outline-2 focus-visible:outline-rose-400">×</button>}
            </span>;
          })}
          {todosVideos.length < LIMITE_VIDEOS_MONTAGEM && <button type="button" onClick={adicionarVideo} disabled={escolhendo}
            className="rounded-lg border border-dashed border-cyan-400/70 bg-cyan-950/40 px-2.5 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-900/50 focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-50">
            + {escolhendo ? t('pipeline.aguardandoSelecao') : t('pipeline.manual.juntar.adicionarVideo')}</button>}
        </div>}
        {avisoVideo && <p role="alert" className="text-xs text-amber-300">{avisoVideo}</p>}
      </div>}
      {mostrarPlayer && <PlayerTrechos key={noPlayer} ref={player} entrada={noPlayer} abrirEm={abrirEm}
        trechos={trechos.map(trecho => fonteDe(trecho) === noPlayer ? trecho : null)} ativo={ativo} setAtivo={setAtivo}
        marcar={(i, chave, segundos) => alterar(i, chave, formatarTempo(segundos))}
        novoTrecho={trechos.length < LIMITE_TRECHOS ? incluir : null} />}
      {!trechos.length && <p className="mt-4 rounded-lg border border-dashed border-purple-700/70 p-4 text-center text-sm text-slate-400">{t('pipeline.manual.vazio')}</p>}
      <ol className="mt-4 space-y-2">
        {trechos.map((trecho, i) => {
          const problema = problemaNaLista(trecho);
          const inicio = lerTempo(trecho.inicio);
          const link = modoInput === 'url' && inicio !== null ? linkNoTempo(entrada, inicio) : null;
          const borda = problema ? 'border-amber-400/70' : 'border-purple-500/60 focus:border-cyan-400';
          const destaque = comPlayer && i === ativo ? ' ring-2 ring-cyan-400/70' : '';
          return <li key={i} data-testid="trecho-manual" onFocus={() => setAtivo(i)}
            className={`rounded-xl border p-3${destaque} ${problema ? 'border-amber-500/50 bg-amber-950/10' : 'border-purple-700/60 bg-[#151024]'}`}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-200">
              {juntar && <span className="flex gap-1">
                <button type="button" disabled={i === 0} onClick={() => mover(i, -1)} aria-label={t('pipeline.manual.juntar.subir', { numero: i + 1 })} className={seta}>↑</button>
                <button type="button" disabled={i === trechos.length - 1} onClick={() => mover(i, 1)} aria-label={t('pipeline.manual.juntar.descer', { numero: i + 1 })} className={seta}>↓</button>
              </span>}
              <p className="font-bold uppercase tracking-wide text-cyan-300">{t('pipeline.manual.trecho', { numero: i + 1 })}</p>
              {(trecho.fonte || (juntar && videos.length > 0)) && <span title={fonteDe(trecho)}
                className="rounded-full border border-purple-400/60 bg-purple-950/60 px-2 py-0.5 text-[11px] font-semibold text-purple-100">
                {t('pipeline.manual.juntar.video', { numero: numeroDoVideo(fonteDe(trecho)) || '?' })}</span>}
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
                {comPlayer && inicio !== null && (juntar || !trecho.fonte) && <button type="button" onClick={() => ver(i, inicio)}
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
  const longa = totalMontagem > DURACAO_MONTAGEM + .01;
  const contagem = <p className="text-xs text-slate-400">{t('pipeline.manual.contagem', { total: trechos.length, maximo: LIMITE_TRECHOS })}
    {juntar && trechos.length > 0 && <span data-testid="duracao-montagem" className={longa ? 'text-amber-300' : 'text-slate-300'}>
      {' · '}{t('pipeline.manual.juntar.duracao', { tempo: formatarTempo(totalMontagem) })}
      {longa && <> ({t('pipeline.manual.juntar.longa', { maximo: DURACAO_MONTAGEM / 60 })})</>}</span>}</p>;
  // Nas etapas do Pipeline (passo ③), os trechos ficam na própria página, sem janela.
  if (embutido) return <section aria-labelledby="titulo-meus-trechos" className="min-w-0 rounded-2xl border border-[#1b1528] bg-[#0a0712] p-4 shadow-xl">
    {conteudo}
    <div className="mt-3">{contagem}</div>
  </section>;
  return <>
    {/* Compacto: o botão e a contagem numa linha, a dica (que também explica o modo) embaixo, para o card
        não crescer além do Modo Estúdio. */}
    <div className="mb-3 flex flex-col gap-2 rounded-lg border border-cyan-500/30 bg-cyan-950/10 p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" onClick={() => setAberto(true)} disabled={carregando}
          className="shrink-0 rounded-lg border border-cyan-400/60 bg-cyan-950 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-900 focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-50">
          {t(trechos.length ? 'pipeline.manual.editar' : 'pipeline.manual.marcar')}
        </button>
        <p className="text-sm font-semibold text-slate-200">{certos === 1 ? t('pipeline.manual.resumoUm') : t('pipeline.manual.resumo', { total: certos })}
          {comProblema > 0 && <span className="font-normal text-amber-300"> · {t('pipeline.manual.resumoProblema', { total: comProblema })}</span>}</p>
      </div>
      <span className="text-xs leading-snug text-slate-400">{t('pipeline.manual.dicaCard')}</span>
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
