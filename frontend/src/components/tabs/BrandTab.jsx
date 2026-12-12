import { useDialog } from '../layout/useDialog';
import React, { useEffect, useRef, useState } from 'react';
import { apiFetch, API_BASE_URL } from '../../api';
import { useI18n } from '../../i18n/useI18n';
import { TituloCompacto } from '../layout/TituloCompacto';
import { BrandRange } from './BrandRange';
import { CORES_LEGENDA, FONTES_LEGENDA as FONTES, margemLateralPct, posicaoLegendaCss } from '../../legendas';
import { ZONAS_PLATAFORMAS, centroDaLegenda, conflitoDaLegenda } from '../../zonasPlataformas';

// Textos em marca.estilos.*; o exemplo é "antes / palavra falada / depois" para destacar a do meio.
const ESTILOS_LEGENDA = ['destaque', 'classico'];
const POSICOES = ['divisao', 'manual', 'topo'];
const CORES = CORES_LEGENDA;
const POSICOES_LEGENDA = ['embaixo', 'divisao', 'topo', 'automatica', 'manual'];
// A plataforma vista na simulação fica neste navegador: é só para conferir, não vai para o corte.
const CHAVE_ZONA = 'clippro.zonaPlataforma';
const limitarAltura = valor => Math.round(Math.max(5, Math.min(95, valor)) * 10) / 10;
// Margem do topo no corte de 1920 px (MARGEM_TOPO_PODCAST no backend), em % da altura.
const TOPO_PCT = 48 / 1920 * 100;

function ExemploLegenda({ id, t }) {
  const [antes, palavra, depois] = ['antes', 'palavra', 'depois'].map(parte => t(`marca.exemplo.${parte}`));
  if (id !== 'destaque') return `${antes} ${palavra} ${depois}`;
  return <>{antes} <span className="inline-block text-[1.22em] leading-none">{palavra}</span> {depois}</>;
}

export function BrandTab({ compacto = false }) {
  const { ask } = useDialog();
  const { t } = useI18n();
  const [config, setConfig] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [aspect, setAspect] = useState(1);
  const simulacaoRef = useRef(null);
  const [arrastando, setArrastando] = useState(false);
  const [arrastandoLegenda, setArrastandoLegenda] = useState(false);
  const [arrastandoTitulo, setArrastandoTitulo] = useState(false);
  const [zona, setZona] = useState(() => {
    try { const salva = localStorage.getItem(CHAVE_ZONA); return ZONAS_PLATAFORMAS[salva] ? salva : ''; } catch { return ''; }
  });
  const escolherZona = id => {
    setZona(id);
    try { if (id) localStorage.setItem(CHAVE_ZONA, id); else localStorage.removeItem(CHAVE_ZONA); } catch { /* sem armazenamento: só não lembra */ }
  };
  useEffect(() => {
    let active = true;
    apiFetch('/marca').then(r => r.json()).then(data => { if (active) setConfig(data); })
      .catch(e => { if (active) setMessage(e.message); });
    return () => { active = false; };
  }, []);
  async function action(callback, success) {
    setBusy(true); setMessage('');
    try { setConfig(await (await callback()).json()); setRevision(Date.now()); setMessage(success); }
    catch (e) { setMessage(e.message); }
    finally { setBusy(false); }
  }
  // Salva só a legenda e o título, preservando ajustes da marca ainda não confirmados na tela.
  async function salvarLegenda(ajustes) {
    setBusy(true); setMessage('');
    try {
      const atual = await (await apiFetch('/marca')).json();
      const salvo = await (await apiFetch('/marca', { method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...atual, ...ajustes }) })).json();
      const legenda = Object.fromEntries(Object.entries(salvo).filter(([chave]) => chave.endsWith('_legenda') || chave.endsWith('_titulo')));
      setConfig(prev => ({ ...prev, ...legenda }));
    } catch (e) { setMessage(e.message); }
    finally { setBusy(false); }
  }
  const width = config ? config.largura_pct : 35;
  const height = Math.min(100, width * 9 / 16 / aspect);
  const effectiveWidth = Math.min(width, height * 16 / 9 * aspect);
  const left = config ? (100 - effectiveWidth) * config.x_pct / 100 : 0;
  const top = !config ? 0 : config.posicao === 'topo' ? TOPO_PCT
    : config.posicao === 'divisao' ? Math.max(0, Math.min(100 - height, 31.640625 - height / 2)) : (100 - height) * config.y_pct / 100;
  const fonteAtual = FONTES.find(f => f.id === config?.fonte_legenda) || FONTES[0];
  const corAtual = CORES[config?.cor_legenda] || CORES.amarelo;
  const estiloExemplo = fonte => ({ fontFamily: `'${fonte.familia}', sans-serif`, fontWeight: fonte.peso,
    color: corAtual, WebkitTextStroke: '0.65px #000', paintOrder: 'stroke fill', textShadow: '1px 2px 0 #000' });
  // Arrastar a marca na simulação: o horizontal vale em todas as posições (como o controle X);
  // o vertical, só no Manual (Topo e Divisão têm a altura definida por regra).
  const arrastarMarca = (evento) => {
    const caixa = simulacaoRef.current?.getBoundingClientRect();
    if (!caixa || busy) return;
    evento.preventDefault();
    evento.currentTarget.setPointerCapture(evento.pointerId);
    setArrastando(true);
    const inicio = { x: evento.clientX, y: evento.clientY, left, top };
    const livreX = 100 - effectiveWidth, livreY = 100 - height;
    const mover = (e) => {
      const novoLeft = inicio.left + (e.clientX - inicio.x) / caixa.width * 100;
      const novoTop = inicio.top + (e.clientY - inicio.y) / caixa.height * 100;
      setConfig(atual => ({
        ...atual,
        x_pct: livreX > 0 ? Math.round(Math.max(0, Math.min(100, novoLeft / livreX * 100))) : atual.x_pct,
        y_pct: atual.posicao === 'manual' && livreY > 0 ? Math.round(Math.max(0, Math.min(100, novoTop / livreY * 100))) : atual.y_pct,
      }));
    };
    const soltar = () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      setArrastando(false);
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
  };
  // Arrastar a legenda ou o título: só na vertical (os dois são sempre centralizados). Salva ao soltar.
  const arrastarAltura = (evento, centro, ajustes, setArrastandoTexto) => {
    const caixa = simulacaoRef.current?.getBoundingClientRect();
    if (!caixa?.height || busy) return;
    evento.preventDefault();
    evento.currentTarget.setPointerCapture?.(evento.pointerId);
    setArrastandoTexto(true);
    const inicio = { y: evento.clientY, centro };
    let altura = inicio.centro;
    const mover = (e) => {
      altura = limitarAltura(inicio.centro + (e.clientY - inicio.y) / caixa.height * 100);
      setConfig(atual => ({ ...atual, ...ajustes(altura) }));
    };
    const soltar = () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      setArrastandoTexto(false);
      salvarLegenda(ajustes(altura));
    };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
  };
  // A legenda arrastada vira "Personalizada".
  const legendaNaAltura = altura => ({ posicao_legenda: 'manual', altura_legenda: altura });
  const tituloNaAltura = altura => ({ altura_titulo: altura });
  const arrastarLegenda = evento => arrastarAltura(evento, centroDaLegenda(config), legendaNaAltura, setArrastandoLegenda);
  const arrastarTitulo = evento => arrastarAltura(evento, config.altura_titulo ?? 22, tituloNaAltura, setArrastandoTitulo);
  const tituloPeloTeclado = (evento) => {
    const passo = { ArrowUp: -1, ArrowDown: 1 }[evento.key];
    if (!passo || busy) return;
    evento.preventDefault();
    setConfig(atual => ({ ...atual, altura_titulo: limitarAltura((atual.altura_titulo ?? 22) + passo * (evento.shiftKey ? 5 : 1)) }));
  };
  const salvarTituloDoTeclado = (evento) => {
    if (evento.key === 'ArrowUp' || evento.key === 'ArrowDown') salvarLegenda({ altura_titulo: config.altura_titulo });
  };
  // Pelo teclado: setas mudam 1% (com Shift, 5%) e salvam ao soltar a tecla.
  const alturaPeloTeclado = (evento) => {
    const passo = { ArrowUp: -1, ArrowDown: 1 }[evento.key];
    if (!passo || busy) return;
    evento.preventDefault();
    const altura = limitarAltura(centroDaLegenda(config) + passo * (evento.shiftKey ? 5 : 1));
    setConfig(atual => ({ ...atual, posicao_legenda: 'manual', altura_legenda: altura }));
  };
  const salvarAlturaDoTeclado = (evento) => {
    if (evento.key === 'ArrowUp' || evento.key === 'ArrowDown') {
      salvarLegenda({ posicao_legenda: 'manual', altura_legenda: config.altura_legenda });
    }
  };
  const mostrarLegenda = config?.mostrar_legenda !== false;
  const mostrarTitulo = config?.mostrar_titulo === true;
  const tamanhoTitulo = config?.tamanho_titulo || 100;
  const zonaAtual = ZONAS_PLATAFORMAS[zona];
  const tamanhoLegenda = config?.tamanho_legenda || 100;
  const margemLegenda = margemLateralPct(tamanhoLegenda);
  const conflito = zonaAtual && mostrarLegenda
    ? conflitoDaLegenda(zonaAtual, centroDaLegenda(config), { tamanho: tamanhoLegenda, margem: margemLegenda }) : null;
  const conflitoTitulo = zonaAtual && mostrarTitulo
    ? conflitoDaLegenda(zonaAtual, config.altura_titulo ?? 22, { tamanho: tamanhoTitulo, margem: margemLateralPct(100) }) : null;
  const posicaoExemplo = posicaoLegendaCss(config);
  // No Compacto, sem o card externo: os cards de dentro ficam direto na página, com o título padrão.
  return <section className={compacto ? '' : 'w-full lg:w-[94%] mx-auto bg-[#0a0712] border border-[#1b1528] p-6 rounded-2xl'}>
    {compacto ? <TituloCompacto titulo={t('marca.titulo')} subtitulo={t('marca.descricao')} secao="marca" /> : <>
    <h2 className="text-lg font-bold text-center">{t('marca.titulo')}</h2>
    <p className="text-sm text-slate-400 mt-3 mb-2 text-center">{t('marca.descricao')}</p>
    <div className="flex justify-center mb-3">
      <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('clippro:como-usar', { detail: 'marca' }))}
        className="rounded-full border border-cyan-400/50 px-2.5 py-0.5 text-[11px] font-bold text-cyan-300 hover:bg-cyan-950/40">
        ? {t('estudio.comoFuncionaPodcast')}
      </button>
    </div>
    </>}
    <p role="status" className="text-sm text-cyan-300">{message}</p>
    {config && <div className={`grid gap-4 items-start ${compacto ? 'mt-2' : 'mt-6'} lg:grid-cols-2 xl:grid-cols-[minmax(230px,15.6%)_minmax(0,820px)_minmax(180px,15.2%)] 3xl:grid-cols-[minmax(230px,15.6%)_minmax(0,820px)_minmax(220px,1fr)_minmax(180px,15.2%)]`}>
      {/* xl:mt-3.5: a borda do card de legenda fica no meio do título dele; os três topos alinham. */}
      <fieldset disabled={busy} className="min-w-0 xl:mt-3.5 flex flex-col gap-5 rounded-xl border border-purple-800/60 bg-purple-950/20 p-4">
        <label>{t('marca.imagem')}
          <input aria-label={t('marca.selecionarImagem')} type="file" accept="image/png" className="block w-full mt-3 text-sm text-slate-300 file:mr-3 file:rounded-lg file:border file:border-cyan-400/50 file:bg-purple-700 file:px-4 file:py-3 file:font-bold file:text-white hover:file:bg-purple-600 cursor-pointer" onChange={event => {
            const file = event.target.files[0];
            if (!file) return;
            if (file.size > 5 * 1024 * 1024) { setMessage(t('marca.limite')); return; }
            action(() => apiFetch('/marca/imagem', { method: 'PUT', headers: { 'Content-Type': 'image/png' }, body: file }), t('marca.imagemEnviada'));
            event.target.value = '';
          }} />
        </label>
        <label><input type="checkbox" checked={config.ativo} disabled={!config.tem_imagem} onChange={e => setConfig({ ...config, ativo: e.target.checked })} /> {t('marca.aplicar')}</label>
        <div role="radiogroup" aria-label={t('marca.posicao')} className="flex flex-col gap-2">
          <span>{t('marca.posicao')}</span>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-purple-800/60 bg-[#05070b]/80 p-1">
            {POSICOES.map(opcao => (
              <button key={opcao} type="button" role="radio" aria-checked={config.posicao === opcao}
                onClick={() => setConfig({ ...config, posicao: opcao })}
                className={`rounded-lg px-2 py-1.5 text-xs font-bold whitespace-nowrap transition ${config.posicao === opcao
                  ? 'bg-gradient-to-r from-[#9333ea]/40 to-[#00ffff]/25 text-white shadow'
                  : 'text-slate-400 hover:bg-[#0e0a1a] hover:text-slate-200'}`}>
                {t(`marca.${opcao}`)}
              </button>
            ))}
          </div>
          <span className="text-xs text-slate-400">{t(`marca.dicas.${config.posicao}`)}</span>
        </div>
        {[['largura_pct', 5, 80], ['x_pct', 0, 100], ['y_pct', 0, 100]].map(([key, min, max]) =>
          <BrandRange key={key} label={t(`marca.controles.${key}`)} min={min} max={max} value={config[key]}
            disabled={key === 'y_pct' && config.posicao === 'topo'}
            onChange={value => setConfig(prev => ({ ...prev, [key]: value }))} />)}
        <button className="bg-gradient-to-r from-purple-600 to-cyan-600 rounded-xl p-3 font-bold hover:brightness-110" onClick={() => action(() => apiFetch('/marca', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) }), config.ativo ? t('marca.salvaAtiva') : t('marca.salvaInativa'))}>{t('marca.salvar')}</button>
        <button disabled={!config.tem_imagem} onClick={async () => { if (await ask(t('marca.removerPergunta'), t('marca.titulo'))) action(() => apiFetch('/marca', { method: 'DELETE' }), t('marca.removida')); }}>{t('marca.remover')}</button>
      </fieldset>
      {/* Em tela bem larga (3xl, ≥1700 px) o wrapper vira "contents": o card do título ganha coluna própria entre a legenda e a simulação. */}
      <div className="text-center xl:mt-3.5 xl:order-3 3xl:contents">
        {/* Título no vídeo, acima da simulação onde ele é arrastado: liga, cor e tamanho. O texto é de cada corte (Revisão). */}
        <fieldset disabled={busy} className="min-w-0 max-w-72 mx-auto mb-3 3xl:order-3 3xl:mt-3.5 3xl:mb-0 3xl:max-w-none 3xl:w-full flex flex-col gap-2 rounded-xl border border-purple-800/60 bg-purple-950/20 px-3 pb-3 pt-1 text-left">
          <legend className="px-2 text-sm font-bold">{t('marca.tituloVideo')}</legend>
          <button type="button" role="switch" aria-checked={mostrarTitulo} disabled={busy}
            onClick={() => salvarLegenda({ mostrar_titulo: !mostrarTitulo })}
            className="self-start flex items-center gap-2 text-xs font-semibold text-slate-300 whitespace-nowrap disabled:opacity-60">
            <span aria-hidden="true" className={`relative inline-block h-5 w-9 rounded-full border transition ${mostrarTitulo ? 'border-cyan-400 bg-cyan-500/40' : 'border-slate-600 bg-slate-800'}`}>
              <span className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white transition-all ${mostrarTitulo ? 'left-[18px]' : 'left-0.5'}`} />
            </span>
            {t('marca.mostrarTitulo')}
          </button>
          <p className="text-xs text-slate-400">{t('marca.tituloTexto')}</p>
          {/* Desligado, o card fica só com a chave e a explicação: a coluna da simulação não cresce à toa. */}
          {mostrarTitulo && <div className="flex flex-col gap-2">
            <div role="radiogroup" aria-label={t('marca.corTitulo')} className="flex items-center flex-wrap gap-2 py-1">
              <span className="w-full text-xs text-slate-400">{t('marca.corTitulo')}</span>
              {Object.entries(CORES).map(([id, cor]) => <button key={id} type="button" role="radio" disabled={busy}
                aria-label={t(`marca.coresLegenda.${id}`)} title={t(`marca.coresLegenda.${id}`)}
                aria-checked={(config.cor_titulo || 'branco') === id}
                onClick={() => salvarLegenda({ cor_titulo: id })}
                className={`w-5 h-5 rounded-full border-2 transition hover:scale-110 focus-visible:outline focus-visible:outline-cyan-300 ${(config.cor_titulo || 'branco') === id ? 'border-white ring-2 ring-cyan-400 ring-offset-2 ring-offset-[#151024]' : 'border-slate-900'}`}
                style={{ backgroundColor: cor }} />)}
            </div>
            <BrandRange label={t('marca.tamanhoTitulo')} min={50} max={130} step={5} value={tamanhoTitulo}
              onChange={value => setConfig(prev => ({ ...prev, tamanho_titulo: value }))}
              onCommit={value => salvarLegenda({ tamanho_titulo: value })} />
          </div>}
        </fieldset>
        <div className="3xl:order-4 3xl:mt-3.5">
        <div role="radiogroup" aria-label={t('marca.zonas.titulo')} className="max-w-72 mx-auto mb-2">
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-purple-800/60 bg-[#05070b]/80 p-1">
            {['', ...Object.keys(ZONAS_PLATAFORMAS)].map(id => <button key={id || 'nenhuma'} type="button" role="radio"
              aria-checked={zona === id} onClick={() => escolherZona(id)}
              className={`whitespace-nowrap rounded-lg px-1 py-1 text-[10px] font-bold leading-tight transition ${zona === id
                ? 'bg-gradient-to-r from-[#9333ea]/40 to-[#00ffff]/25 text-white shadow'
                : 'text-slate-400 hover:bg-[#0e0a1a] hover:text-slate-200'}`}>
              {id ? ZONAS_PLATAFORMAS[id].rotulo : t('marca.zonas.nenhuma')}
            </button>)}
          </div>
        </div>
        <div ref={simulacaoRef} style={{ containerType: 'inline-size' }} className="relative w-full max-w-72 mx-auto aspect-[9/16] bg-slate-900 overflow-hidden rounded-xl border border-purple-500/40 touch-none">
          {config.posicao === 'divisao' && <div className="absolute top-0 w-full aspect-video bg-slate-700 flex items-center justify-center text-xs">{t('marca.webcamIlustrativa')}</div>}
          <span className="absolute bottom-1/3 w-full text-center text-slate-500 text-xs">{t('marca.conteudoCorte')}</span>
          {zonaAtual && <div data-testid="zonas-plataforma" aria-hidden="true" className="absolute inset-0 z-[5] pointer-events-none text-[9px] font-bold text-white/90">
            {[['topo', { top: 0, left: 0, right: 0, height: `${zonaAtual.topo}%` }],
              ['base', { bottom: 0, left: 0, right: 0, height: `${zonaAtual.base}%` }],
              ['coluna', { right: 0, top: `${zonaAtual.coluna.inicio}%`, bottom: `${zonaAtual.base}%`, width: `${zonaAtual.coluna.largura}%` }]]
              .map(([parte, estilo]) => <div key={parte} data-zona={parte} style={estilo}
                className={`absolute flex justify-center overflow-hidden border border-dashed border-rose-300/80 bg-rose-500/25 p-0.5 text-center leading-tight ${{ topo: 'items-start', base: 'items-end', coluna: 'items-center' }[parte]}`}>
                <span className={parte === 'coluna' ? '[writing-mode:vertical-rl]' : ''}>{t(`marca.zonas.${parte}`)}</span>
              </div>)}
          </div>}
          {mostrarLegenda && <span role="slider" tabIndex={0} aria-label={t('marca.alturaLegenda')}
            aria-valuemin={5} aria-valuemax={95} aria-valuenow={Math.round(centroDaLegenda(config))} aria-valuetext={`${Math.round(centroDaLegenda(config))}%`}
            title={t('marca.arrastarLegenda')} onPointerDown={arrastarLegenda} onKeyDown={alturaPeloTeclado} onKeyUp={salvarAlturaDoTeclado}
            className={`absolute z-10 text-center leading-snug select-none touch-none rounded outline-dashed outline-1 focus-visible:outline-cyan-300 ${arrastandoLegenda ? 'cursor-grabbing outline-cyan-300' : 'cursor-ns-resize outline-transparent hover:outline-cyan-300/70'}`}
            style={{ ...estiloExemplo(fonteAtual), fontSize: `${14.8148 * tamanhoLegenda / 100}cqw`, left: `${margemLegenda}%`, right: `${margemLegenda}%`, ...posicaoExemplo }}>
            <ExemploLegenda id={config.estilo_legenda} t={t} />
          </span>}
          {mostrarTitulo && <span role="slider" tabIndex={0} aria-label={t('marca.alturaTitulo')}
            aria-valuemin={5} aria-valuemax={95} aria-valuenow={Math.round(config.altura_titulo ?? 22)} aria-valuetext={`${Math.round(config.altura_titulo ?? 22)}%`}
            title={t('marca.arrastarTitulo')} onPointerDown={arrastarTitulo} onKeyDown={tituloPeloTeclado} onKeyUp={salvarTituloDoTeclado}
            className={`absolute z-10 text-center leading-snug select-none touch-none rounded outline-dashed outline-1 focus-visible:outline-cyan-300 ${arrastandoTitulo ? 'cursor-grabbing outline-cyan-300' : 'cursor-ns-resize outline-transparent hover:outline-cyan-300/70'}`}
            style={{ ...estiloExemplo(fonteAtual), color: CORES[config.cor_titulo] || CORES.branco, fontSize: `${14.8148 * tamanhoTitulo / 100}cqw`,
              left: `${margemLateralPct(100)}%`, right: `${margemLateralPct(100)}%`, top: `${config.altura_titulo ?? 22}%`, transform: 'translateY(-50%)' }}>
            {t('marca.exemploTitulo')}
          </span>}
          {config.tem_imagem && <img src={`${API_BASE_URL}/marca/imagem?t=${revision}`} alt={t('marca.altMarca')} onLoad={e => setAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} onPointerDown={arrastarMarca} draggable={false} title={t('marca.arrastar')}
            className={`absolute select-none outline-dashed outline-1 ${arrastando ? 'cursor-grabbing outline-cyan-300' : 'cursor-grab outline-transparent hover:outline-cyan-300/70'}`}
            style={{ width: `${effectiveWidth}%`, height: `${height}%`, left: `${left}%`, top: `${top}%`, opacity: config.ativo ? 1 : 0.35 }} />}
        </div>
        {zonaAtual && <p role="status" className={`text-xs max-w-72 mx-auto mt-2 font-semibold ${conflito ? 'text-amber-300' : 'text-emerald-300'}`}>
          {!mostrarLegenda ? null : conflito ? t(`marca.zonas.conflito.${conflito}`, { plataforma: zonaAtual.nome }) : t('marca.zonas.livre', { plataforma: zonaAtual.nome })}
        </p>}
        {zonaAtual && <p className="text-[11px] text-slate-500 max-w-72 mx-auto mt-1">{t('marca.zonas.aviso')}</p>}
        {zonaAtual && mostrarTitulo && <p role="status" className={`text-xs max-w-72 mx-auto mt-1 font-semibold ${conflitoTitulo ? 'text-amber-300' : 'text-emerald-300'}`}>
          {t(conflitoTitulo ? 'marca.zonas.conflitoTitulo' : 'marca.zonas.livreTitulo', { plataforma: zonaAtual.nome })}
        </p>}
        {mostrarLegenda && <p className="text-xs text-cyan-300 max-w-72 mx-auto mt-2">{t('marca.arrastarLegenda')}</p>}
        {mostrarTitulo && <p className="text-xs text-cyan-300 max-w-72 mx-auto mt-2">{t('marca.arrastarTitulo')}</p>}
        {config.tem_imagem && <p className="text-xs text-cyan-300 max-w-72 mx-auto mt-2">{t(config.posicao === 'manual' ? 'marca.arrastarManual' : 'marca.arrastarHorizontal')}</p>}
        <p className="text-xs text-slate-400 max-w-72 mx-auto mt-2">{t('marca.simulacao')}</p>
        </div>
      </div>
      <fieldset disabled={busy || !mostrarLegenda} className="min-w-0 self-stretch flex flex-col rounded-xl border border-purple-800/60 bg-purple-950/20 p-4 lg:col-span-2 xl:col-span-1 xl:order-2">
        {/* A chave fica na legenda do fieldset: assim continua clicável com os controles desligados. */}
        <legend className="px-2 text-lg font-bold flex flex-wrap items-center gap-x-4 gap-y-1">
          {t('marca.estiloTitulo')}
          <button type="button" role="switch" aria-checked={mostrarLegenda} disabled={busy}
            onClick={() => salvarLegenda({ mostrar_legenda: !mostrarLegenda })}
            className="flex items-center gap-2 text-xs font-semibold text-slate-300 whitespace-nowrap disabled:opacity-60">
            <span aria-hidden="true" className={`relative inline-block h-5 w-9 rounded-full border transition ${mostrarLegenda ? 'border-cyan-400 bg-cyan-500/40' : 'border-slate-600 bg-slate-800'}`}>
              <span className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white transition-all ${mostrarLegenda ? 'left-[18px]' : 'left-0.5'}`} />
            </span>
            {t('marca.mostrarLegenda')}
          </button>
        </legend>
        {!mostrarLegenda && <p role="status" className="text-xs text-amber-300 mb-3 font-semibold">{t('marca.semLegendaAviso')}</p>}
        <div className={`flex flex-col flex-1 ${mostrarLegenda ? '' : 'opacity-40'}`}>
        <p className="text-xs text-slate-400 mb-3">{t('marca.estiloTexto')}</p>
        <div role="radiogroup" aria-label={t('marca.posicaoLegenda')} className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-1 rounded-xl border border-purple-800/60 bg-[#05070b]/80 p-1 mb-4">
          {POSICOES_LEGENDA.map(id => <button key={id} type="button" role="radio"
            aria-checked={(config.posicao_legenda || 'automatica') === id}
            onClick={() => salvarLegenda({ posicao_legenda: id })}
            className={`rounded-lg px-2 py-2 text-xs font-bold transition ${(config.posicao_legenda || 'automatica') === id
              ? 'bg-gradient-to-r from-[#9333ea]/40 to-[#00ffff]/25 text-white shadow'
              : 'text-slate-400 hover:bg-[#0e0a1a] hover:text-slate-200'}`}>
            {t(`marca.posicoesLegenda.${id}`)}
          </button>)}
        </div>
        <div className="flex items-center justify-between flex-wrap gap-x-6 gap-y-3 mb-4">
        <div role="radiogroup" aria-label={t('marca.corLegenda')} className="flex items-center flex-wrap gap-2.5 py-1">
          <span className="text-xs text-slate-400 mr-1">{t('marca.corLegenda')}</span>
          {Object.entries(CORES).map(([id, cor]) => <button key={id} type="button" role="radio"
            aria-label={t(`marca.coresLegenda.${id}`)} title={t(`marca.coresLegenda.${id}`)}
            aria-checked={(config.cor_legenda || 'amarelo') === id}
            onClick={() => salvarLegenda({ cor_legenda: id })}
            className={`w-6 h-6 rounded-full border-2 transition hover:scale-110 focus-visible:outline focus-visible:outline-cyan-300 ${(config.cor_legenda || 'amarelo') === id ? 'border-white ring-2 ring-cyan-400 ring-offset-2 ring-offset-[#151024]' : 'border-slate-900'}`}
            style={{ backgroundColor: cor }} />)}
        </div>
        <div className="w-[202px] max-w-full ml-auto">
          <BrandRange label={t('marca.tamanhoLegenda')} min={50} max={130} step={5} value={config.tamanho_legenda || 100}
            onChange={value => setConfig(prev => ({ ...prev, tamanho_legenda: value }))}
            onCommit={value => salvarLegenda({ tamanho_legenda: value })} />
        </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
          {FONTES.map(fonte => <div key={fonte.id} role="group" aria-label={fonte.nome} className="min-w-0">
            <div className="flex justify-center">
              <span style={{ fontFamily: `'${fonte.familia}', sans-serif`, fontWeight: fonte.peso }} className={`inline-flex h-7 items-center rounded-full border px-3 text-sm ${(config.fonte_legenda || 'bangers') === fonte.id
                ? 'border-cyan-400/70 bg-cyan-950/30 text-cyan-200' : 'border-purple-700/60 bg-[#151024] text-slate-300'}`}>
                {fonte.nome}
              </span>
            </div>
            <svg aria-hidden="true" viewBox="0 0 100 16" preserveAspectRatio="none" className="w-full h-4 text-purple-500/60">
              <path d="M50 0 V5 Q50 8 47 8 H28 Q25 8 25 11 V16 M50 5 Q50 8 53 8 H72 Q75 8 75 11 V16"
                fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="grid grid-cols-2 gap-2">
            {[...ESTILOS_LEGENDA].reverse().map(id => <label key={id} title={t(`marca.estilos.${id}.descricao`)} className={`min-w-0 cursor-pointer rounded-lg border px-2 py-1.5 flex flex-col gap-1 ${config.estilo_legenda === id && (config.fonte_legenda || 'bangers') === fonte.id ? 'border-cyan-400 bg-cyan-950/30' : 'border-purple-700/60 bg-[#151024] hover:border-purple-500'}`}>
              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <input type="radio" name="fonte_estilo_legenda" value={`${fonte.id}-${id}`} aria-label={`${fonte.nome} · ${t(`marca.estilos.${id}.nome`)}`}
                  checked={config.estilo_legenda === id && (config.fonte_legenda || 'bangers') === fonte.id}
                  onChange={() => salvarLegenda({ fonte_legenda: fonte.id, estilo_legenda: id })} />
                {t(`marca.estilos.${id}.nome`)}
              </span>
              <span aria-hidden="true" className="flex items-center justify-center h-[72px] min-[1800px]:h-14 shrink-0 rounded-md bg-slate-800 px-1 py-1 text-center leading-[1.2]"
                style={{ ...estiloExemplo(fonte), fontSize: '17.6px' }}><span><ExemploLegenda id={id} t={t} /></span></span>
            </label>)}
            </div>
          </div>)}
        </div>
        <div className="mt-3 space-y-1 text-[11px] text-slate-400 leading-snug text-center">
          {ESTILOS_LEGENDA.map(id => <p key={id}><span className="font-semibold">{t(`marca.estilos.${id}.nome`)}:</span> {t(`marca.estilos.${id}.descricao`)}</p>)}
        </div>
        <p className="text-xs text-slate-400 leading-relaxed text-center mt-auto pt-4">{t(`marca.dicasLegenda.${config.posicao_legenda || 'automatica'}`)}</p>
        </div>
      </fieldset>
    </div>}
    {config && <aside className="mt-6 rounded-xl border border-cyan-800/50 bg-gradient-to-br from-purple-950/40 to-cyan-950/20 p-5 text-sm text-slate-300 leading-relaxed">
      <h3 className="text-lg font-bold text-cyan-200 mb-4">{t('marca.identidade')}</h3>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-3">
          <h4 className="font-semibold text-slate-100">{t('marca.titulo')}</h4>
          <p>{t('marca.identidadeTexto')}</p>
          <ol className="list-decimal pl-5 space-y-2"><li>{t('marca.passo1')}</li><li>{t('marca.passo2')}</li><li>{t('marca.passo3')}</li></ol>
        </div>
        <div className="space-y-3">
          <h4 className="font-semibold text-slate-100">{t('marca.explicacaoLegendasTitulo')}</h4>
          <p>{t('marca.legendasAutomaticas')}</p>
          <p>{t('marca.legendasAplicacao')}</p>
        </div>
        <div className="space-y-3">
          <h4 className="font-semibold text-slate-100">{t('marca.explicacaoPosicoesTitulo')}</h4>
          <p>{t('marca.automatica')}</p>
          <p>{t('marca.podcast')}</p>
          <p className="rounded-lg border border-purple-600/40 bg-purple-950/40 p-3">{t('marca.mudancas')}</p>
        </div>
      </div>
    </aside>}
  </section>;
}
