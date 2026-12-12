import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/useI18n';
import { CORES_LEGENDA, FONTES_LEGENDA, margemLateralPct, posicaoLegendaCss } from '../../legendas';

function Icon({ kind }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {kind === 'play' && <path d="m8 5 11 7-11 7V5Z" />}
    {kind === 'pause' && <path d="M8 5v14M16 5v14" />}
    {kind === 'reset' && <><path d="M3 10a9 9 0 1 1 2 8M3 4v6h6" /></>}
    {kind === 'left' && <path d="M19 12H5m6-6-6 6 6 6" />}
    {kind === 'right' && <path d="M5 12h14m-6-6 6 6-6 6" />}
  </svg>;
}

/** Título e legenda por cima de uma prévia 9:16, com a fonte, as cores, os tamanhos e as alturas da
 *  Marca do Canal. Sem a aparência carregada, a legenda sai no estilo simples de antes. */
function TextosNoCorte({ aparencia, titulo, legenda }) {
  const fonte = FONTES_LEGENDA.find(f => f.id === aparencia?.fonte_legenda) || FONTES_LEGENDA[0];
  const texto = cor => ({ fontFamily: `'${fonte.familia}', sans-serif`, fontWeight: fonte.peso, color: cor,
    WebkitTextStroke: '0.65px #000', paintOrder: 'stroke fill', textShadow: '1px 2px 0 #000' });
  const tamanhoLegenda = aparencia?.tamanho_legenda || 100;
  const margemLegenda = margemLateralPct(tamanhoLegenda);
  return <>
    {aparencia?.mostrar_legenda !== false && legenda && <span className="pointer-events-none absolute text-center leading-snug"
      style={{ ...texto(CORES_LEGENDA[aparencia?.cor_legenda] || CORES_LEGENDA.amarelo), fontSize: `${14.8148 * tamanhoLegenda / 100}cqw`,
        left: `${margemLegenda}%`, right: `${margemLegenda}%`, ...posicaoLegendaCss(aparencia) }}>{legenda}</span>}
    {aparencia?.mostrar_titulo && titulo?.trim() && <span data-testid="titulo-na-previa" className="pointer-events-none absolute text-center leading-snug"
      style={{ ...texto(CORES_LEGENDA[aparencia.cor_titulo] || CORES_LEGENDA.branco), fontSize: `${14.8148 * (aparencia.tamanho_titulo || 100) / 100}cqw`,
        left: `${margemLateralPct(100)}%`, right: `${margemLateralPct(100)}%`, top: `${aparencia.altura_titulo ?? 22}%`, transform: 'translateY(-50%)' }}>{titulo}</span>}
  </>;
}

/** Card de cima da Revisão: prévia vertical do corte (com título e legenda) no centro, o que vier em
 *  ``children`` à esquerda dela (o campo do título) e, embaixo, a linha do tempo com os limites do corte. */
export function ReviewCutRange({ corte, mediaUrl, sourcePlayer, onChange, aparencia, children }) {
  const { t } = useI18n();
  const panel = useRef(null);
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [tickCount, setTickCount] = useState(7);
  const [position, setPosition] = useState(corte.inicio_corte);
  const start = corte.inicio_corte;
  const end = corte.fim_corte;
  const duration = corte.duracao;
  const left = 100 * start / duration;
  const right = 100 * end / duration;
  const subtitle = corte.legendas.find(g => position >= g.start && position < g.end)?.text;

  useEffect(() => {
    const element = panel.current;
    const update = () => setTickCount(Math.max(3, Math.min(9, Math.floor((element?.clientWidth ?? 600) / 80))));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const source = sourcePlayer.current;
    const pausePreview = () => video.current?.pause();
    source?.addEventListener('play', pausePreview);
    return () => source?.removeEventListener('play', pausePreview);
  }, [sourcePlayer]);

  function seek(value) {
    const player = video.current;
    player.pause();
    player.currentTime = value;
    setPosition(value);
  }

  function boundary(edge, value) {
    const next = edge === 'start' ? Math.max(0, Math.min(value, end - .01))
      : Math.min(duration, Math.max(value, start + .01));
    const rounded = Math.round(next * 100) / 100;
    onChange(edge === 'start' ? rounded : start, edge === 'end' ? rounded : end);
    seek(edge === 'start' ? next : Math.max(start, next - .05));
  }

  function toggle() {
    const player = video.current;
    if (!player.paused) { player.pause(); return; }
    sourcePlayer.current?.pause();
    if (player.currentTime < start || player.currentTime >= end - .01) player.currentTime = start;
    player.play().catch(() => setPlaying(false));
  }

  const button = 'flex h-7 w-8 items-center justify-center rounded-md border border-purple-500/60 bg-purple-950 text-cyan-200 hover:border-cyan-400 hover:bg-cyan-950 focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-30 disabled:cursor-not-allowed';
  const arrow = (edge, delta, label) => <button type="button" className={button} title={t(label)} aria-label={t(label)}
    disabled={edge === 'start' ? (delta < 0 ? start <= 0 : start >= end - .01) : (delta < 0 ? end <= start + .01 : end >= duration)}
    onClick={() => boundary(edge, (edge === 'start' ? start : end) + delta)}><Icon kind={delta < 0 ? 'left' : 'right'} /></button>;
  const exato = (edge, valor, minimo, maximo, cor, rotulo) => <input type="number" min={minimo} max={maximo} step="0.01" value={valor}
    aria-label={t(rotulo)} onChange={e => { if (e.target.value !== '' && Number.isFinite(e.target.valueAsNumber)) boundary(edge, e.target.valueAsNumber); }}
    className={`w-20 rounded border ${cor} bg-[#0e0a1a] px-1 py-0.5 text-[11px] text-cyan-300`} />;
  return <section ref={panel} className="review-cut-range relative min-w-0 rounded-xl border border-purple-500/50 bg-purple-950/20 p-3 lg:col-start-2 lg:row-start-1" aria-label={t('revisao.limitesTitulo')}>
    <span className="absolute inset-x-0 -top-[18px] text-center text-[10px] text-slate-400">{t('revisao.previaApoio')}</span>
    <div className="review-cut-range__topo grid min-h-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-4">
    <div className="min-w-0 w-full max-w-[380px] justify-self-start overflow-y-auto flex flex-col gap-3">{children}</div>
    <div className="review-reference-frame relative h-full shrink-0 overflow-hidden rounded-lg bg-black" style={{ aspectRatio: '9 / 16', containerType: 'inline-size' }}>
      <video ref={video} src={mediaUrl} preload="metadata" playsInline className="h-full w-full object-contain"
        onLoadedMetadata={e => { e.currentTarget.currentTime = start; }}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onTimeUpdate={e => {
          const player = e.currentTarget;
          if (!player.paused && player.currentTime >= end) { player.pause(); player.currentTime = end; }
          setPosition(player.currentTime);
        }} />
      <TextosNoCorte aparencia={aparencia} titulo={corte.titulo} legenda={subtitle} />
    </div>
    <div aria-hidden="true" />
    </div>
    <div className="review-trim-timeline" style={{ '--trim-start': `${left}%`, '--trim-width': `${right-left}%`, '--trim-position': `${Math.max(0, Math.min(100, 100*position/duration))}%` }}>
      <div className="review-trim-timeline__track" aria-hidden="true"><div className="review-trim-timeline__selection" /><div className="review-trim-timeline__position" /></div>
      <input className="review-trim-timeline__input review-trim-timeline__input--start" type="range" min="0" max={duration} step="0.01" value={start}
        aria-label={t('revisao.inicioCorte')} aria-valuetext={`${start.toFixed(2)} s`} title={`${t('revisao.inicio')} ${start.toFixed(2)}`}
        onChange={e => boundary('start', Number(e.target.value))} />
      <input className="review-trim-timeline__input review-trim-timeline__input--end" type="range" min="0" max={duration} step="0.01" value={end}
        aria-label={t('revisao.fimCorte')} aria-valuetext={`${end.toFixed(2)} s`} title={`${t('revisao.fim')} ${end.toFixed(2)}`}
        onChange={e => boundary('end', Number(e.target.value))} />
      <div className="flex justify-between pt-5 font-mono text-[9px] text-slate-500" aria-hidden="true">{Array.from({ length: tickCount }, (_, i) => <span key={i}>{(duration * i / (tickCount - 1)).toFixed(1)}</span>)}</div>
    </div>
    <div className="flex items-center justify-between gap-1">
      <div className="flex items-center gap-1">{arrow('start', -.1, 'revisao.anteciparInicio')}{arrow('start', .1, 'revisao.avancarInicio')}
        {exato('start', start, 0, end - .01, 'border-cyan-700', 'revisao.inicioExato')}</div>
      <div className="flex gap-1">
      <button type="button" className={button} title={t(playing ? 'revisao.pausarSelecao' : 'revisao.reproduzirSelecao')} aria-label={t(playing ? 'revisao.pausarSelecao' : 'revisao.reproduzirSelecao')} onClick={toggle}><Icon kind={playing ? 'pause' : 'play'} /></button>
      <button type="button" className={button} title={t('revisao.restaurarLimites')} aria-label={t('revisao.restaurarLimites')} onClick={() => {
        const initialStart = corte.inicio_inicial ?? 0;
        onChange(initialStart, corte.fim_inicial ?? duration); seek(initialStart);
      }}><Icon kind="reset" /></button>
      </div>
      <div className="flex items-center gap-1">{exato('end', end, start + .01, duration, 'border-purple-700', 'revisao.fimExato')}
        {arrow('end', -.1, 'revisao.anteciparFim')}{arrow('end', .1, 'revisao.avancarFim')}</div>
    </div>
    <p className="text-center text-[10px] text-cyan-300">{t('revisao.duracaoSelecao', { duracao: (end-start).toFixed(2) })}</p>
  </section>;
}
