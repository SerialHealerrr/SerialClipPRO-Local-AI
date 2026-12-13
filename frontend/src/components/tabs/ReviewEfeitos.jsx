import { useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch } from '../../api';
import { useI18n } from '../../i18n/useI18n';
import { NavIcon } from '../icons/Icons';
import { CAMERA, FATORES, INTENSIDADES, TEMPO, TRANSICAO, TREMOR, ajustarEfeitos, novoEfeito, previaNoTempo, problemaDosEfeitos } from '../../efeitosCorte';

const botao = 'rounded-lg border px-2.5 py-1.5 text-xs font-bold focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-40';
const COR = {
  velocidade: 'border-cyan-300/80 bg-cyan-500/45', remover: 'border-rose-300/80 bg-rose-500/45',
  zoom: 'border-lime-300/80 bg-lime-500/40', tremor: 'border-amber-300/80 bg-amber-500/45',
  flash: 'border-white/90 bg-slate-100/35', escurecer: 'border-slate-400 bg-slate-950/85', desfoque: 'border-violet-300/80 bg-violet-500/40',
};
const BIBLIOTECA = [['tempo', TEMPO], ['impacto', CAMERA], ['transicao', TRANSICAO]];
const EM_BREVE = ['som', 'imagem'];
/** Barras da onda desenhadas no máximo: mais que isso não aparece na largura da linha do tempo. */
const BARRAS = 360;

/** Onda do áudio do trecho do corte, no fundo da faixa Tempo: mostra falas, picos e silêncios. */
function OndaDoAudio({ onda, inicio, fim }) {
  const barras = useMemo(() => {
    if (!onda?.picos?.length) return [];
    const de = Math.max(0, Math.floor(inicio * onda.por_segundo));
    const ate = Math.min(onda.picos.length, Math.ceil(fim * onda.por_segundo));
    const trecho = onda.picos.slice(de, ate);
    const grupo = Math.max(1, Math.ceil(trecho.length / BARRAS));
    const lista = [];
    for (let i = 0; i < trecho.length; i += grupo) lista.push(Math.max(...trecho.slice(i, i + grupo)));
    return lista;
  }, [onda, inicio, fim]);
  if (!barras.length) return null;
  // Raiz quadrada: falas baixas continuam visíveis ao lado dos picos.
  const caminho = barras.map((pico, i) => {
    const altura = Math.max(2, Math.sqrt(pico) * 92);
    return `M${i + 0.5} ${50 - altura / 2}v${altura}`;
  }).join('');
  return <svg aria-hidden="true" data-testid="onda-audio" viewBox={`0 0 ${barras.length} 100`} preserveAspectRatio="none"
    className="pointer-events-none absolute inset-0 h-full w-full">
    <defs><linearGradient id="onda-cor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#67e8f9" stopOpacity=".55" /><stop offset=".5" stopColor="#c084fc" stopOpacity=".75" />
      <stop offset="1" stopColor="#67e8f9" stopOpacity=".55" />
    </linearGradient></defs>
    <path d={caminho} stroke="url(#onda-cor)" strokeWidth="0.62" fill="none" />
  </svg>;
}

/**
 * Aba ③ Efeitos do Editar Corte: player do corte com a prévia instantânea, a linha do tempo dos efeitos
 * (faixa Tempo: velocidade e remover; faixa Imagem: zoom e tremor) e a biblioteca. A prévia é simulada no
 * navegador sobre o original (ritmo do player, pulo dos pedaços removidos, zoom e tremor por CSS); o vídeo
 * final, com a legenda e o enquadramento, sai no Aplicar. Os tempos ficam no relógio do original da base.
 */
export function ReviewEfeitos({ corte, mediaUrl, efeitos, onChange, visivel }) {
  const { t } = useI18n();
  const video = useRef(null);
  // Área das faixas, sem a coluna dos nomes: o clique e a agulha usam a mesma medida.
  const trilho = useRef(null);
  const [agora, setAgora] = useState(corte.inicio_corte);
  const [ativo, setAtivo] = useState(null);
  const [onda, setOnda] = useState(null);
  // Efeito da biblioteca sob o mouse (ou com foco): a caixa de dica mostra a descrição dele.
  const [emDestaque, setEmDestaque] = useState(null);
  const inicio = corte.inicio_corte;
  const fim = corte.fim_corte;
  const duracao = fim - inicio;
  const previa = previaNoTempo(efeitos, agora, inicio, fim);
  const problema = problemaDosEfeitos(ajustarEfeitos(efeitos, inicio, fim), inicio, fim);
  const selecionado = ativo !== null && ativo < efeitos.length ? efeitos[ativo] : null;
  const emendas = (corte.emendas || []).filter(emenda => emenda > inicio && emenda < fim);

  // Onda do áudio: pedida quando a aba abre pela primeira vez; sem ela, a faixa só fica sem o desenho.
  useEffect(() => {
    if (!visivel || onda) return;
    let vivo = true;
    apiFetch(`/revisao/clips/${corte.id}/onda`).then(resposta => resposta.json())
      .then(dados => { if (vivo) setOnda(dados); }).catch(() => { if (vivo) setOnda({ picos: [] }); });
    return () => { vivo = false; };
  }, [visivel, onda, corte.id]);

  // Aba escondida: o vídeo para (o editor mantém as abas montadas).
  useEffect(() => { if (!visivel) video.current?.pause(); }, [visivel]);

  // Enquanto toca, a cada quadro: ritmo do trecho, pulo do pedaço removido e parada no fim do corte.
  useEffect(() => {
    let quadro;
    const passo = () => {
      const el = video.current;
      if (el && !el.paused) {
        let tempo = el.currentTime;
        const efeito = previaNoTempo(efeitos, tempo);
        if (efeito.pularPara !== null && efeito.pularPara > tempo) { el.currentTime = efeito.pularPara; tempo = efeito.pularPara; }
        if (el.playbackRate !== efeito.ritmo) el.playbackRate = efeito.ritmo;
        if (tempo >= fim) { el.pause(); el.currentTime = fim; tempo = fim; }
        setAgora(tempo);
      }
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [efeitos, fim]);

  const irPara = segundos => {
    const destino = Math.max(inicio, Math.min(segundos, fim));
    if (video.current) video.current.currentTime = destino;
    setAgora(destino);
  };
  const tocar = () => {
    const el = video.current;
    if (!el) return;
    if (el.currentTime >= fim - 0.05 || el.currentTime < inicio) el.currentTime = inicio;
    el.play().catch(() => {});
  };
  const pularPelaBarra = evento => {
    const caixa = trilho.current?.getBoundingClientRect();
    if (!caixa?.width) return;
    irPara(inicio + (evento.clientX - caixa.left) / caixa.width * duracao);
  };

  const alterar = (i, mudanca) => onChange(efeitos.map((e, n) => n === i ? { ...e, ...mudanca } : e));
  const adicionar = tipo => {
    const efeito = novoEfeito(tipo, agora, inicio, fim);
    if (!efeito) return;
    onChange([...efeitos, efeito]);
    setAtivo(efeitos.length);
  };
  const excluir = i => { onChange(efeitos.filter((_, n) => n !== i)); setAtivo(null); };
  const marcar = (lado, valor) => {
    if (!selecionado) return;
    const limite = Math.round(Math.max(inicio, Math.min(valor, fim)) * 1000) / 1000;
    alterar(ativo, { [lado]: limite });
  };
  const relativo = segundos => `${Math.max(0, segundos - inicio).toFixed(1).replace('.', t('revisao.efeitos.decimal'))} s`;
  const nome = tipo => t(`revisao.efeitos.tipos.${tipo}.nome`);

  const bloco = (efeito, i) => {
    const de = Math.max(efeito.inicio, inicio);
    const ate = Math.min(efeito.fim, fim);
    if (ate <= de) return null;
    const comProblema = problema?.indice === i;
    // Selecionado: a cor do tipo continua, com contorno branco; com problema, âmbar.
    const cor = comProblema ? 'border-amber-200 bg-amber-500/70 text-amber-50' : `${COR[efeito.tipo]} text-white`;
    const destaque = i === ativo ? 'z-10 ring-2 ring-white shadow-[0_0_10px_rgba(255,255,255,.45)]' : '';
    const detalhe = efeito.tipo === 'velocidade' ? ` ${efeito.fator}x` : '';
    return <button key={i} type="button" aria-pressed={i === ativo}
      aria-label={t('revisao.efeitos.bloco', { nome: nome(efeito.tipo) + detalhe, inicio: relativo(efeito.inicio), fim: relativo(efeito.fim) })}
      onPointerDown={e => e.stopPropagation()} onClick={() => { setAtivo(i); irPara(efeito.inicio); }}
      style={{ left: `${(de - inicio) / duracao * 100}%`, width: `max(1.5rem, ${(ate - de) / duracao * 100}%)` }}
      className={`absolute inset-y-1 flex items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded border px-1 text-[10px] font-bold ${cor} ${destaque}`}>
      <NavIcon nome={efeito.tipo} metallic={false} className="h-3 w-3 shrink-0" />{detalhe && <span>{detalhe.trim()}</span>}
    </button>;
  };
  const faixa = (tipos, rotulo, comOnda = false) => <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2">
    <span className="text-[10px] font-bold uppercase leading-tight tracking-wide text-slate-400">{rotulo}</span>
    <div className={`relative overflow-hidden rounded-md border border-purple-800/70 bg-[#151024] ${comOnda ? 'h-14' : 'h-8'}`}>
      {comOnda && <OndaDoAudio onda={onda} inicio={inicio} fim={fim} />}
      {efeitos.map((e, i) => tipos.includes(e.tipo) ? bloco(e, i) : null)}
    </div>
  </div>;

  return <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-purple-700/60 bg-[#090612] p-3">
      <div className="relative overflow-hidden rounded-lg bg-black">
        <video ref={video} src={mediaUrl} preload="metadata" aria-label={t('revisao.efeitos.video')}
          onLoadedMetadata={e => { e.currentTarget.currentTime = inicio; }}
          onSeeked={e => setAgora(e.currentTarget.currentTime)} onClick={() => (video.current?.paused ? tocar() : video.current.pause())}
          style={{ transform: `scale(${previa.zoom})`, transition: 'transform 120ms ease-out', '--tremor': previa.tremor ? `${TREMOR[previa.tremor] / 4}px` : '0px',
            filter: previa.desfoque ? `blur(${previa.desfoque * 0.6}px)` : undefined }}
          className={`efeitos-previa mx-auto w-full cursor-pointer ${previa.tremor ? 'previa-tremor' : ''}`} />
        {previa.brilho !== 0 && <div aria-hidden="true" data-testid="previa-brilho" className="pointer-events-none absolute inset-0"
          style={{ background: previa.brilho > 0 ? '#fff' : '#000', opacity: Math.abs(previa.brilho) }} />}
        <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-slate-200">{t('revisao.efeitos.previa')}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={tocar} className={`${botao} flex items-center gap-1.5 border-lime-400/60 bg-lime-950/60 text-lime-100 hover:bg-lime-900/60`}><NavIcon nome="tocar" className="h-3.5 w-3.5" />{t('revisao.efeitos.tocar')}</button>
        <button type="button" onClick={() => video.current?.pause()} className={`${botao} flex items-center gap-1.5 border-purple-400/60 bg-purple-950 text-purple-100 hover:bg-purple-900`}><NavIcon nome="pausar" className="h-3.5 w-3.5" />{t('revisao.efeitos.pausar')}</button>
        <span className="font-mono text-sm text-lime-300">{relativo(agora)} / {relativo(fim)}</span>
        {previa.ritmo !== 1 && <span className="rounded-full border border-cyan-400/60 px-2 text-[11px] font-bold text-cyan-200">{previa.ritmo}x</span>}
      </div>

      {/* Linha do tempo do corte: clique (ou arraste) fora dos blocos para pular; o bloco abre para ajustar. */}
      <div data-testid="linha-efeitos" title={t('revisao.efeitos.dicaLinha')}
        onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); pularPelaBarra(e); }}
        onPointerMove={e => { if (e.buttons === 1) pularPelaBarra(e); }}
        className="relative flex cursor-pointer touch-none flex-col gap-1.5">
        {faixa(TEMPO, t('revisao.efeitos.faixaTempo'), true)}
        {faixa(CAMERA, t('revisao.efeitos.faixaImagem'))}
        {faixa(TRANSICAO, t('revisao.efeitos.faixaTransicao'))}
        <div ref={trilho} aria-hidden="true" data-testid="trilho-efeitos" className="pointer-events-none absolute inset-y-0 left-[5rem] right-0">
          {/* Montagem (Juntar os trechos): onde um trecho encontra o outro, bom lugar para uma transição. */}
          {emendas.map(emenda => <div key={emenda} data-testid="emenda" className="absolute inset-y-0 border-l-2 border-dashed border-amber-200/80"
            style={{ left: `${(emenda - inicio) / duracao * 100}%` }} />)}
          <div className="absolute inset-y-0 w-0.5 bg-lime-300 shadow-[0_0_6px_#bef264]" style={{ left: `${(agora - inicio) / duracao * 100}%` }} />
        </div>
      </div>

      {emendas.length > 0 && <p className="flex items-center gap-2 text-[11px] text-slate-400">
        <span aria-hidden="true" className="h-3 border-l-2 border-dashed border-amber-200/80" />{t('revisao.efeitos.emendas', { total: emendas.length })}</p>}

      {problema && <p role="alert" className="rounded-lg border border-amber-500/50 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
        {t(`revisao.efeitos.problemas.${problema.chave}`)}</p>}

      {selecionado ? <div className="flex flex-col gap-2 rounded-lg border border-cyan-500/50 bg-cyan-950/20 p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-bold text-cyan-100"><NavIcon nome={selecionado.tipo} className="h-5 w-5 shrink-0" />{nome(selecionado.tipo)}
            <span className="ml-2 font-mono font-normal text-slate-300">{relativo(selecionado.inicio)} → {relativo(selecionado.fim)}</span></p>
          <button type="button" onClick={() => excluir(ativo)} className={`${botao} border-rose-400/60 bg-rose-950/50 text-rose-100 hover:bg-rose-900/60`}>{t('revisao.efeitos.excluir')}</button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => marcar('inicio', agora)} className={`${botao} border-cyan-400/60 bg-cyan-950 text-cyan-100 hover:bg-cyan-900`}>[ {t('revisao.efeitos.inicioAqui')}</button>
          <button type="button" onClick={() => marcar('fim', agora)} className={`${botao} border-cyan-400/60 bg-cyan-950 text-cyan-100 hover:bg-cyan-900`}>{t('revisao.efeitos.fimAqui')} ]</button>
          <button type="button" onClick={() => { irPara(Math.max(inicio, selecionado.inicio - 1)); tocar(); }}
            className={`${botao} flex items-center gap-1.5 border-lime-400/60 bg-lime-950/60 text-lime-100 hover:bg-lime-900/60`}><NavIcon nome="tocar" className="h-3.5 w-3.5" />{t('revisao.efeitos.verEfeito')}</button>
        </div>
        {selecionado.tipo === 'velocidade' && <div role="radiogroup" aria-label={t('revisao.efeitos.fator')} className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-semibold text-slate-200">{t('revisao.efeitos.fator')}</span>
          {FATORES.map(fator => <button key={fator} type="button" role="radio" aria-checked={selecionado.fator === fator}
            onClick={() => alterar(ativo, { fator })}
            className={`${botao} ${selecionado.fator === fator ? 'border-cyan-300 bg-cyan-500/40 text-white' : 'border-purple-700 text-slate-300 hover:border-cyan-400'}`}>{fator}x</button>)}
        </div>}
        {INTENSIDADES[selecionado.tipo] && <div role="radiogroup" aria-label={t('revisao.efeitos.intensidade')} className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-semibold text-slate-200">{t('revisao.efeitos.intensidade')}</span>
          {INTENSIDADES[selecionado.tipo].map(nivel => <button key={nivel} type="button" role="radio" aria-checked={selecionado.intensidade === nivel}
            onClick={() => alterar(ativo, { intensidade: nivel })}
            className={`${botao} ${selecionado.intensidade === nivel ? 'border-cyan-300 bg-cyan-500/40 text-white' : 'border-purple-700 text-slate-300 hover:border-cyan-400'}`}>{t(`revisao.efeitos.intensidades.${nivel}`)}</button>)}
        </div>}
      </div> : <p className="text-xs text-slate-400">{t(efeitos.length ? 'revisao.efeitos.escolhaBloco' : 'revisao.efeitos.nenhum')}</p>}
    </div>

    <aside aria-labelledby="titulo-biblioteca" className="flex flex-col gap-2.5 rounded-xl border border-purple-700/60 bg-[#0b0816] p-3">
      <h4 id="titulo-biblioteca" className="text-sm font-bold text-purple-100">{t('revisao.efeitos.biblioteca')}</h4>
      {/* Uma caixa só de dica: a descrição do efeito sob o mouse ou com foco; sem nenhum, como a biblioteca funciona. */}
      <p data-testid="dica-biblioteca" className="min-h-[4.2rem] rounded-lg border border-purple-800/60 bg-[#120d22] px-2.5 py-2 text-[11px] leading-snug text-slate-300">
        {emDestaque ? <><span className="font-bold text-white">{nome(emDestaque)}: </span>{t(`revisao.efeitos.tipos.${emDestaque}.dica`)}</>
          : t('revisao.efeitos.dicaBiblioteca')}
      </p>
      {BIBLIOTECA.map(([grupo, tipos]) => <div key={grupo} className="flex flex-col gap-1.5">
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{t(`revisao.efeitos.grupos.${grupo}`)}</p>
        <div className="grid grid-cols-2 gap-1.5">
          {tipos.map(tipo => <button key={tipo} type="button" onClick={() => adicionar(tipo)} aria-describedby={`dica-efeito-${tipo}`}
            onMouseEnter={() => setEmDestaque(tipo)} onMouseLeave={() => setEmDestaque(null)}
            onFocus={() => setEmDestaque(tipo)} onBlur={() => setEmDestaque(null)}
            className="flex min-w-0 items-center gap-2 rounded-lg border border-purple-700/70 bg-[#120d22] p-1.5 text-left transition hover:border-cyan-400 hover:bg-cyan-950/30 focus-visible:outline-2 focus-visible:outline-cyan-400">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-500/40 bg-gradient-to-b from-slate-700/40 to-slate-950/60 shadow-[inset_0_1px_0_rgba(255,255,255,.12)]">
              <NavIcon nome={tipo} className="h-4 w-4" /></span>
            <span className="text-[11px] font-bold leading-tight text-white">{nome(tipo)}</span>
            <span id={`dica-efeito-${tipo}`} className="sr-only">{t(`revisao.efeitos.tipos.${tipo}.dica`)}</span>
          </button>)}
        </div>
      </div>)}
      <div className="flex flex-col gap-1.5">
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{t('revisao.efeitos.grupos.emBreve')}</p>
        <div className="flex flex-wrap gap-1.5">
          {EM_BREVE.map(tipo => <span key={tipo} className="flex items-center gap-1.5 rounded-full border border-dashed border-slate-700 px-2 py-1 text-[11px] text-slate-500">
            <NavIcon nome={tipo} className="h-3.5 w-3.5 shrink-0 opacity-60" />{nome(tipo)}</span>)}
        </div>
      </div>
    </aside>
  </div>;
}
