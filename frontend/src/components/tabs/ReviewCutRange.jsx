import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/useI18n';
import { MontagemCorte } from '../studio/MontagemCorte';
import { CORES_LEGENDA, FONTES_LEGENDA, limitarAltura, margemLateralPct, posicaoLegendaCss } from '../../legendas';
import { centroDaLegenda } from '../../zonasPlataformas';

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
 *  Marca do Canal. Sem a aparência carregada, a legenda sai no estilo simples de antes.
 *  ``arrastar``: atributos que deixam a legenda arrastável; sem frase no instante, ``fantasma`` aparece
 *  apagada no lugar dela, para dar onde pegar. */
function TextosNoCorte({ aparencia, titulo, legenda, fantasma, arrastar }) {
  const fonte = FONTES_LEGENDA.find(f => f.id === aparencia?.fonte_legenda) || FONTES_LEGENDA[0];
  const texto = cor => ({ fontFamily: `'${fonte.familia}', sans-serif`, fontWeight: fonte.peso, color: cor,
    WebkitTextStroke: '0.65px #000', paintOrder: 'stroke fill', textShadow: '1px 2px 0 #000' });
  const tamanhoLegenda = aparencia?.tamanho_legenda || 100;
  const margemLegenda = margemLateralPct(tamanhoLegenda);
  const frase = legenda || (arrastar && fantasma);
  return <>
    {aparencia?.mostrar_legenda !== false && frase && <span data-testid="legenda-na-previa" {...arrastar}
      className={`absolute text-center leading-snug ${legenda ? '' : 'opacity-50'} ${arrastar ? arrastar.className : 'pointer-events-none'}`}
      style={{ ...texto(CORES_LEGENDA[aparencia?.cor_legenda] || CORES_LEGENDA.amarelo), fontSize: `${14.8148 * tamanhoLegenda / 100}cqw`,
        left: `${margemLegenda}%`, right: `${margemLegenda}%`, ...posicaoLegendaCss(aparencia) }}>{frase}</span>}
    {aparencia?.mostrar_titulo && titulo?.trim() && <span data-testid="titulo-na-previa" className="pointer-events-none absolute text-center leading-snug"
      style={{ ...texto(CORES_LEGENDA[aparencia.cor_titulo] || CORES_LEGENDA.branco), fontSize: `${14.8148 * (aparencia.tamanho_titulo || 100) / 100}cqw`,
        left: `${margemLateralPct(100)}%`, right: `${margemLateralPct(100)}%`, top: `${aparencia.altura_titulo ?? 22}%`, transform: 'translateY(-50%)' }}>{titulo}</span>}
  </>;
}

/** Etapa Texto e título, num card só: o título à esquerda, as legendas ao lado e, no canto direito, a
 *  prévia vertical (o único player do editor) com a posição e os limites do corte logo abaixo dela.
 *  O play da seleção para no fim do corte; a reprodução pelos controles do vídeo segue livre. */
export function ReviewCutRange({ corte, mediaUrl, onPlayer, onTime, onChange, onAlturaLegenda, aparencia, enquadramento, titulo, legendas }) {
  const { t } = useI18n();
  const panel = useRef(null);
  const video = useRef(null);
  const tocandoSelecao = useRef(false);
  // A montagem do corte usa vídeos espelho (recortes do mesmo original) que seguem este player.
  const tela = useRef(null);
  const [aspecto, setAspecto] = useState(16 / 9);
  const espelhos = () => [...(tela.current?.querySelectorAll('video[data-espelho]') ?? [])];
  function alinharEspelhos(tocar) {
    const atual = video.current;
    if (!atual) return;
    for (const espelho of espelhos()) {
      if (Math.abs(espelho.currentTime - atual.currentTime) > .12) espelho.currentTime = atual.currentTime;
      if (tocar === true && espelho.paused) espelho.play()?.catch?.(() => {});
      if (tocar === false && !espelho.paused) espelho.pause();
    }
  }
  // Espelhos que aparecem depois (trocar o enquadramento) entram no tempo e no estado do player.
  useEffect(() => { alinharEspelhos(video.current ? !video.current.paused : false); });
  const [playing, setPlaying] = useState(false);
  const [tickCount, setTickCount] = useState(7);
  const [position, setPosition] = useState(corte.inicio_corte);
  const start = corte.inicio_corte;
  const end = corte.fim_corte;
  const duration = corte.duracao;
  const left = 100 * start / duration;
  const right = 100 * end / duration;
  const subtitle = corte.legendas.find(g => position >= g.start && position < g.end)?.text;

  // Altura da legenda só neste corte (arrastada na prévia); sem ela vale a posição da Marca do Canal.
  const [arrastandoLegenda, setArrastandoLegenda] = useState(false);
  const aparenciaDoCorte = corte.altura_legenda == null ? aparencia
    : { ...aparencia, posicao_legenda: 'manual', altura_legenda: corte.altura_legenda };
  const centroLegenda = corte.altura_legenda ?? centroDaLegenda(aparencia);
  function arrastarLegenda(evento) {
    const caixa = tela.current?.getBoundingClientRect();
    if (!caixa?.height) return;
    evento.preventDefault();
    evento.currentTarget.setPointerCapture?.(evento.pointerId);
    setArrastandoLegenda(true);
    const inicio = { y: evento.clientY, centro: centroLegenda };
    // Só o movimento muda a altura: um clique sem arrastar não tira a legenda do padrão da Marca.
    const mover = e => onAlturaLegenda(limitarAltura(inicio.centro + (e.clientY - inicio.y) / caixa.height * 100));
    const soltar = () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      setArrastandoLegenda(false);
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
  }
  // Pelo teclado: setas mudam 1% (com Shift, 5%).
  function alturaPeloTeclado(evento) {
    const passo = { ArrowUp: -1, ArrowDown: 1 }[evento.key];
    if (!passo) return;
    evento.preventDefault();
    onAlturaLegenda(limitarAltura(centroLegenda + passo * (evento.shiftKey ? 5 : 1)));
  }
  const legendaArrastavel = onAlturaLegenda && aparencia && {
    role: 'slider', tabIndex: 0, 'aria-label': t('revisao.alturaLegenda'), 'aria-valuemin': 5, 'aria-valuemax': 95,
    'aria-valuenow': Math.round(centroLegenda), 'aria-valuetext': `${Math.round(centroLegenda)}%`,
    title: t('revisao.arrastarLegenda'), onPointerDown: arrastarLegenda, onKeyDown: alturaPeloTeclado,
    className: `z-10 select-none touch-none rounded outline-dashed outline-1 focus-visible:outline-cyan-300 ${arrastandoLegenda ? 'cursor-grabbing outline-cyan-300' : 'cursor-ns-resize outline-transparent hover:outline-cyan-300/70'}`,
  };

  useEffect(() => {
    const element = panel.current;
    const update = () => setTickCount(Math.max(3, Math.min(9, Math.floor((element?.clientWidth ?? 300) / 70))));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function seek(value) {
    const atual = video.current;
    tocandoSelecao.current = false;
    atual.pause();
    atual.currentTime = value;
    setPosition(value); onTime(value);
  }

  function boundary(edge, value) {
    const next = edge === 'start' ? Math.max(0, Math.min(value, end - .01))
      : Math.min(duration, Math.max(value, start + .01));
    const rounded = Math.round(next * 100) / 100;
    onChange(edge === 'start' ? rounded : start, edge === 'end' ? rounded : end);
    seek(edge === 'start' ? next : Math.max(start, next - .05));
  }

  /** Um play só. Dentro do corte toca até o fim dele e para; parado no fim, recomeça do início do corte.
   *  Fora do corte (a pessoa levou a posição até lá para decidir se estende) toca livre. */
  function toggle() {
    const atual = video.current;
    if (!atual.paused) { atual.pause(); return; }
    if (Math.abs(atual.currentTime - end) < .06) atual.currentTime = start;
    tocandoSelecao.current = atual.currentTime >= start - .01 && atual.currentTime < end;
    atual.play().catch(() => setPlaying(false));
  }

  const button = 'flex h-7 w-8 items-center justify-center rounded-md border border-purple-500/60 bg-purple-950 text-cyan-200 hover:border-cyan-400 hover:bg-cyan-950 focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-30 disabled:cursor-not-allowed';
  const arrow = (edge, delta, label) => <button type="button" className={button} title={t(label)} aria-label={t(label)}
    disabled={edge === 'start' ? (delta < 0 ? start <= 0 : start >= end - .01) : (delta < 0 ? end <= start + .01 : end >= duration)}
    onClick={() => boundary(edge, (edge === 'start' ? start : end) + delta)}><Icon kind={delta < 0 ? 'left' : 'right'} /></button>;
  const exato = (edge, valor, minimo, maximo, cor, rotulo) => <input type="number" min={minimo} max={maximo} step="0.01" value={valor}
    aria-label={t(rotulo)} onChange={e => { if (e.target.value !== '' && Number.isFinite(e.target.valueAsNumber)) boundary(edge, e.target.valueAsNumber); }}
    className={`w-16 rounded border ${cor} bg-[#0e0a1a] px-1 py-0.5 text-[11px] text-cyan-300`} />;
  return <section className="review-cut-range min-w-0 rounded-xl border border-purple-500/50 bg-purple-950/20 p-3 sm:p-4" aria-label={t('revisao.limitesTitulo')}>
    {/* Título | legendas | (espaço para o que vier, como modelos de título) | prévia no canto direito, como o
        corte final, com os controles logo abaixo dela. */}
    <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,520px)_minmax(0,1fr)_auto]">
    <div className="min-w-0 flex flex-col gap-3">{titulo}</div>
    {/* As legendas acompanham a altura da coluna da prévia e rolam por dentro dela. */}
    <div className="flex min-w-0 max-h-[520px] flex-col lg:h-0 lg:min-h-full lg:max-h-none">{legendas}</div>
    <div aria-hidden="true" className="hidden lg:block" />
    <div className="flex w-full flex-col gap-2 justify-self-center sm:w-[400px]">
    <div ref={tela} data-testid="previa-corte" className="review-cut-range__previa review-reference-frame relative self-center overflow-hidden rounded-lg bg-black" style={{ aspectRatio: '9 / 16', containerType: 'inline-size' }}>
      {/* O player (som e tempo) fica escondido; a tela mostra o corte montado com o enquadramento. */}
      <video ref={el => { video.current = el; onPlayer(el); }} src={mediaUrl} preload="metadata" playsInline className="hidden"
        onLoadedMetadata={e => {
          const atual = e.currentTarget;
          if (atual.videoWidth > 0 && atual.videoHeight > 0) setAspecto(atual.videoWidth / atual.videoHeight);
          atual.currentTime = start;
        }}
        onPlay={() => { setPlaying(true); alinharEspelhos(true); }}
        onPause={() => { setPlaying(false); tocandoSelecao.current = false; alinharEspelhos(false); }}
        onEnded={() => setPlaying(false)} onSeeked={() => alinharEspelhos()}
        onTimeUpdate={e => {
          const atual = e.currentTarget;
          if (tocandoSelecao.current && !atual.paused && atual.currentTime >= end) { atual.pause(); atual.currentTime = end; }
          setPosition(atual.currentTime); onTime(atual.currentTime); alinharEspelhos();
        }} />
      <MontagemCorte value={enquadramento} mediaUrl={mediaUrl} aspecto={aspecto} />
      <TextosNoCorte aparencia={aparenciaDoCorte} titulo={corte.titulo} legenda={subtitle}
        fantasma={corte.legendas[0]?.text} arrastar={legendaArrastavel} />
    </div>
    {enquadramento.ativo && <p className="text-center text-[10px] leading-snug text-slate-400">{t('revisao.previaAproximada')}</p>}
    {/* Posição no vídeo. */}
    <input type="range" min="0" max={duration} step="0.01" value={position} aria-label={t('revisao.posicaoVideo')}
      aria-valuetext={`${position.toFixed(2)} s`} onChange={e => seek(Number(e.target.value))} className="w-full accent-cyan-400" />
    {/* Limites do corte. */}
    <div ref={panel} className="review-trim-timeline" style={{ '--trim-start': `${left}%`, '--trim-width': `${right-left}%`, '--trim-position': `${Math.max(0, Math.min(100, 100*position/duration))}%` }}>
      <div className="review-trim-timeline__track" aria-hidden="true"><div className="review-trim-timeline__selection" /><div className="review-trim-timeline__position" /></div>
      <input className="review-trim-timeline__input review-trim-timeline__input--start" type="range" min="0" max={duration} step="0.01" value={start}
        aria-label={t('revisao.inicioCorte')} aria-valuetext={`${start.toFixed(2)} s`} title={`${t('revisao.inicio')} ${start.toFixed(2)}`}
        onChange={e => boundary('start', Number(e.target.value))} />
      <input className="review-trim-timeline__input review-trim-timeline__input--end" type="range" min="0" max={duration} step="0.01" value={end}
        aria-label={t('revisao.fimCorte')} aria-valuetext={`${end.toFixed(2)} s`} title={`${t('revisao.fim')} ${end.toFixed(2)}`}
        onChange={e => boundary('end', Number(e.target.value))} />
      <div className="flex justify-between pt-5 font-mono text-[9px] text-slate-500" aria-hidden="true">{Array.from({ length: tickCount }, (_, i) => <span key={i}>{(duration * i / (tickCount - 1)).toFixed(1)}</span>)}</div>
    </div>
    {/* Uma linha só: início | play e restaurar | fim. */}
    <div className="flex items-center justify-between gap-1">
      <div className="flex items-center gap-1">{arrow('start', -.1, 'revisao.anteciparInicio')}{arrow('start', .1, 'revisao.avancarInicio')}
        {exato('start', start, 0, end - .01, 'border-cyan-700', 'revisao.inicioExato')}</div>
      <div className="flex items-center gap-1">
      <button type="button" className={button} title={t(playing ? 'revisao.pausarSelecao' : 'revisao.reproduzirSelecao')} aria-label={t(playing ? 'revisao.pausarSelecao' : 'revisao.reproduzirSelecao')} onClick={toggle}><Icon kind={playing ? 'pause' : 'play'} /></button>
      <button type="button" className={button} title={t('revisao.restaurarLimites')} aria-label={t('revisao.restaurarLimites')} onClick={() => {
        const initialStart = corte.inicio_inicial ?? 0;
        onChange(initialStart, corte.fim_inicial ?? duration); seek(initialStart);
      }}><Icon kind="reset" /></button>
      </div>
      <div className="flex items-center gap-1">{exato('end', end, start + .01, duration, 'border-purple-700', 'revisao.fimExato')}
        {arrow('end', -.1, 'revisao.anteciparFim')}{arrow('end', .1, 'revisao.avancarFim')}</div>
    </div>
    <p className="text-center text-[11px] leading-snug text-cyan-300">{t('revisao.posicaoAtual', { tempo: position.toFixed(2) })}<br />{t('revisao.duracaoSelecao', { duracao: (end-start).toFixed(2) })}</p>
    </div>
    </div>
  </section>;
}
