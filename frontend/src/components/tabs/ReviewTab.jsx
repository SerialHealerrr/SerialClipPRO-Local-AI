import React, { useEffect, useRef, useState } from 'react';
import { apiFetch, API_BASE_URL, MEDIA_BASE_URL } from '../../api';
import { ClipThumbnail } from '../layout/ClipThumbnail';
import { clipIdentity } from '../../clipIdentity';
import { useDialog } from '../layout/useDialog';
import { useI18n, useTAtual } from '../../i18n/useI18n';
import { EditorEnquadramento } from '../studio/EditorEnquadramento';
import { configParaEnquadramento, enquadramentoParaConfig } from '../studio/enquadramento';
import { notaDoCorte, ordenarPelaNota } from '../../notaCorte';
import { CirculoNota } from '../layout/CirculoNota';
import { resumoLegenda } from '../../legendas';
import { TituloCompacto } from '../layout/TituloCompacto';
import { ReviewCutRange } from './ReviewCutRange';
import { useLargura, useTelaLarga } from '../studio/useEstudioHorizontal';
import { ReviewEfeitos } from './ReviewEfeitos';
import { ajustarEfeitos, duracaoFinal as duracaoComEfeitos, problemaNoIntervalo, totalNoIntervalo } from '../../efeitosCorte';

function TempoLegenda({ label, value, onChange }) {
  const [draft, setDraft] = useState(null);
  return <input aria-label={label} type="number" min="0" step="0.01"
    value={draft ?? value.toFixed(2)}
    onFocus={() => setDraft(value.toFixed(2))}
    onChange={e => {
      setDraft(e.target.value);
      if (e.target.value !== '' && Number.isFinite(e.target.valueAsNumber) && e.target.valueAsNumber >= 0) {
        onChange(Number(e.target.valueAsNumber.toFixed(2)));
      }
    }}
    onBlur={() => setDraft(null)}
    className="block w-20 rounded-md border border-purple-500/60 bg-[#090612] px-2 py-1 text-sm font-semibold text-cyan-200 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30" />;
}

/** O que o usuário edita num corte, para saber se há algo a perder ao fechar. */
const edicao = corte => JSON.stringify([corte.legendas, corte.inicio_corte, corte.fim_corte, corte.titulo, corte.altura_legenda, corte.efeitos]);
// Mesmo limite e mesmos caracteres recusados do backend (LIMITE_TITULO em core/subtitles.py).
const LIMITE_TITULO = 70;
const limparTitulo = texto => texto.replace(/[\r\n<>{}\\]+/g, ' ').replace(/ {2,}/g, ' ').slice(0, LIMITE_TITULO);

/** Abas das etapas do corte na Revisão: ① Texto e ② Enquadramento. Os efeitos têm a página Edição de Cortes. */
function EtapasCorte({ etapa, onEtapa, enquadramentoAlterado }) {
  const { t } = useI18n();
  const etapas = [['texto', '①'], ['enquadramento', '②']];
  function teclado(event) {
    const ativas = etapas.map(([id]) => id);
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!passo) return;
    event.preventDefault();
    const proxima = ativas[(ativas.indexOf(etapa) + passo + ativas.length) % ativas.length];
    onEtapa(proxima);
    document.getElementById(`aba-etapa-${proxima}`)?.focus();
  }
  return <div role="tablist" aria-label={t('revisao.etapas.titulo')} onKeyDown={teclado}
    className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-purple-800/60 bg-[#05070b]/80 p-1">
    {etapas.map(([id, numero]) => {
      const ativa = etapa === id;
      return <button key={id} id={`aba-etapa-${id}`} type="button" role="tab" aria-selected={ativa}
        aria-controls={`etapa-${id}`} tabIndex={ativa ? 0 : -1}
        onClick={() => onEtapa(id)}
        className={`flex items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition ${ativa
          ? 'bg-gradient-to-r from-[#9333ea]/40 to-[#00ffff]/25 text-white shadow'
          : 'text-slate-400 hover:bg-[#0e0a1a] hover:text-slate-200'}`}>
        <span aria-hidden="true">{numero}</span>{t(`revisao.etapas.${id}`)}
        {id === 'enquadramento' && enquadramentoAlterado && <span className="text-[10px] font-normal text-cyan-300">· {t('revisao.enquadramentoAlterado')}</span>}
      </button>;
    })}
  </div>;
}

/**
 * Revisão de Cortes e Edição de Cortes: a mesma lista e o mesmo editor, cada página com a sua parte.
 * A Revisão corrige o que o app gerou (texto, título, início e fim, enquadramento); a Edição dá o
 * acabamento com os efeitos, sobre o intervalo que a Revisão deixou. Os dois Aplicar mandam o corte
 * inteiro, então o que a outra página fez continua valendo.
 * ``abrirCorte`` ({ nome, vez }) abre um corte pedido de fora, pelos botões da galeria do Pipeline.
 */
export function ReviewTab({ detalhesClips = {}, ordenarPorNota = false, modo = 'revisao', abrirCorte = null }) {
  const naEdicao = modo === 'edicao';
  // Textos próprios de cada página: título, descrição, botões e a janela do editor.
  const pagina = naEdicao ? 'edicao' : 'revisao';
  const [clips, setClips] = useState([]);
  const [corte, setCorte] = useState(null);
  const [busy, setBusy] = useState(false);
  // Corte que o backend está refazendo agora (borda animada no card dele).
  const [renderizando, setRenderizando] = useState(null);
  const [message, setMessage] = useState('');
  const [time, setTime] = useState(0);
  const [origem, setOrigem] = useState('salvos');
  // Enquadramento individual do corte aberto; só vai no pedido se for alterado.
  const [enquadramento, setEnquadramento] = useState(null);
  const [enquadramentoAlterado, setEnquadramentoAlterado] = useState(false);
  // Etapa do editor: na Revisão, ① Texto (legendas e título) ou ② Enquadramento; na Edição, só os Efeitos.
  const etapaInicial = naEdicao ? 'efeitos' : 'texto';
  const [etapa, setEtapa] = useState(etapaInicial);
  const [erroOriginal, setErroOriginal] = useState(false);
  const [aparencia, setAparencia] = useState(null);
  // Tela larga: o editor ocupa a tela, sem rolar, e o enquadramento usa o Estúdio na
  // horizontal, o mesmo do Pipeline.
  const telaLarga = useTelaLarga();
  const horizontal = telaLarga;
  const quadroRef = useRef(null);
  const larguraQuadro = useLargura(quadroRef, horizontal && Boolean(corte));
  const [larguraEditor, setLarguraEditor] = useState(0);
  const comoAbriu = useRef('');
  const [erroAparencia, setErroAparencia] = useState(false);
  const modal = useRef(null);
  const player = useRef(null);
  const estavaExecutando = useRef(false);
  const { ask } = useDialog();
  const { t } = useI18n();
  // Números com o separador decimal do idioma (vírgula em português) nos textos para a pessoa.
  const decimal = (valor, casas) => valor.toFixed(casas).replace('.', t('revisao.efeitos.decimal'));
  const tAtual = useTAtual();
  // Corte pedido pela galeria do Pipeline: abre assim que a lista chega, uma vez só (cada pedido
  // monta a página de novo, pela key no App).
  const pedido = useRef(abrirCorte?.pagina === modo ? abrirCorte : null);
  async function carregar() {
    try {
      const lista = await (await apiFetch('/revisao/clips')).json();
      setClips(lista);
      const nome = pedido.current?.nome;
      if (nome) {
        pedido.current = null;
        const corteDaGaleria = lista.find(c => c.nome === nome);
        if (corteDaGaleria?.id) abrir(corteDaGaleria.id);
        else setMessage(t('revisao.semBaseCorte'));
      }
    } catch (e) { setMessage(e.message); }
  }
  // Só ao montar: o Atualizar lista chama de novo, e o pedido da galeria vale uma vez por montagem.
  useEffect(() => { const timer = setTimeout(carregar, 0); return () => clearTimeout(timer); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (corte && !modal.current.open) modal.current.showModal();
    if (!corte && modal.current.open) modal.current.close();
  }, [corte]);
  useEffect(() => {
    let active = true;
    let timer;
    async function poll() {
      try {
        const status = await (await apiFetch('/revisao/status')).json();
        if (!active) return;
        setBusy(status.executando);
        setRenderizando(status.executando ? status.id ?? null : null);
        if (status.executando) setMessage(tAtual.current('revisao.reaplicando'));
        else if (estavaExecutando.current && !status.erro) setMessage(tAtual.current('revisao.concluida'));
        estavaExecutando.current = status.executando;
        if (status.erro) setMessage(tAtual.current('revisao.naoConcluida', { erro: status.erro }));
      } catch (e) { if (active) setMessage(e.message); }
      finally { if (active) timer = setTimeout(poll, 1500); }
    }
    poll();
    return () => { active = false; clearTimeout(timer); };
  }, [tAtual]);
  async function lerAparencia() {
    const dados = await (await apiFetch('/marca')).json();
    setAparencia(dados); setErroAparencia(false);
    return dados;
  }
  async function abrir(id) {
    try {
      const dados = await (await apiFetch(`/revisao/clips/${id}`)).json();
      // Bases salvas antes do arredondamento guardam resíduos da subtração (10.450000000000001).
      const limite = (valor, padrao) => Math.min(dados.duracao, Math.round((valor ?? padrao) * 1000) / 1000);
      const aberto = { ...dados, titulo: dados.titulo || '', altura_legenda: dados.altura_legenda ?? null, efeitos: dados.efeitos ?? [], inicio_corte: limite(dados.inicio_corte, 0), fim_corte: limite(dados.fim_corte, dados.duracao),
        inicio_inicial: limite(dados.inicio_inicial, 0), fim_inicial: limite(dados.fim_inicial, dados.duracao) };
      setCorte(aberto);
      comoAbriu.current = edicao(aberto);
      setEnquadramento(configParaEnquadramento(dados.config));
      setEnquadramentoAlterado(false); setErroOriginal(false); setEtapa(etapaInicial);
      setTime(dados.inicio_corte ?? 0); setMessage('');
      setAparencia(null); setErroAparencia(false);
      try { await lerAparencia(); }
      catch { setErroAparencia(true); }
    } catch (e) { setMessage(e.message); }
  }
  // Só pergunta antes de fechar quando há algo a perder: legendas, limites ou enquadramento mudados.
  const alterado = () => Boolean(corte) && (enquadramentoAlterado || edicao(corte) !== comoAbriu.current);
  async function fechar() {
    if (!alterado() || await ask(t('revisao.fecharPergunta'), t(`${pagina}.titulo`))) {
      player.current?.pause(); modal.current?.close(); setCorte(null);
      return true;
    }
    return false;
  }
  function alterar(i, chave, valor) {
    setCorte(prev => ({ ...prev, legendas: prev.legendas.map((g, n) => n === i ? { ...g, [chave]: valor } : g) }));
  }
  function alterarEnquadramento(valor) {
    setEnquadramento(valor); setEnquadramentoAlterado(true);
  }
  async function aplicar() {
    try {
      if (!(corte.inicio_corte >= 0 && corte.inicio_corte < corte.fim_corte && corte.fim_corte <= corte.duracao)) {
        setMessage(t('revisao.limitesInvalidos')); return;
      }
      const efeitos = ajustarEfeitos(corte.efeitos, corte.inicio_corte, corte.fim_corte);
      const problema = problemaNoIntervalo(corte.efeitos, corte.inicio_corte, corte.fim_corte);
      // Na Revisão não há a linha dos efeitos: a frase diz onde resolver.
      if (problema) {
        const frase = t(`revisao.efeitos.problemas.${problema.chave}`);
        setMessage(naEdicao ? frase : `${frase} ${t('revisao.efeitosNaEdicao')}`); return;
      }
      const duracaoFinal = duracaoComEfeitos(efeitos, corte.inicio_corte, corte.fim_corte);
      // Reconsulta antes de confirmar: não usa um resumo que ficou antigo durante a edição.
      const atualizada = await lerAparencia();
      const pergunta = naEdicao ? 'edicao.aplicarPergunta'
        : enquadramentoAlterado ? 'revisao.aplicarPerguntaEnquadramento' : 'revisao.aplicarPergunta';
      if (!await ask(`${t(pergunta)}\n\n${t('revisao.intervaloResumo', { inicio: decimal(corte.inicio_corte, 2), fim: decimal(corte.fim_corte, 2), duracao: decimal(corte.fim_corte - corte.inicio_corte, 2) })}${efeitos.length ? `\n${t('revisao.efeitos.resumo', { total: efeitos.length, duracao: decimal(duracaoFinal, 1) })}` : ''}\n\n${resumoLegenda(atualizada, t)}${corte.altura_legenda == null ? '' : `\n${t('revisao.legendaNesteCorteResumo', { altura: Math.round(corte.altura_legenda) })}`}`, t(`${pagina}.aplicarTitulo`))) return;
      player.current?.pause();
      await apiFetch(`/revisao/clips/${corte.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revisao: corte.revisao, legendas: corte.legendas, inicio: corte.inicio_corte, fim: corte.fim_corte,
          // A lista inteira: efeitos fora do intervalo atual ficam guardados e voltam se o corte aumentar.
          titulo: corte.titulo.trim(), altura_legenda: corte.altura_legenda, efeitos: corte.efeitos,
          ...(enquadramentoAlterado && { enquadramento: enquadramentoParaConfig(enquadramento) }) }) });
      setBusy(true); setCorte(null); setMessage(t('revisao.iniciada'));
    } catch (e) { setMessage(e.message); }
  }
  const atual = corte?.legendas.find(g => time >= g.start && time < g.end);
  return <>
  <TituloCompacto titulo={t(`${pagina}.titulo`)} subtitulo={t(`${pagina}.descricao`)} secao={pagina} />
  {/* Sem card de fundo, como as outras páginas: só os cards dos cortes. A Edição tem o ciano e o azul
      dela nos botões e na janela, para não se confundir com a Revisão. */}
  <section>
    {/* Uma linha só: atualizar à esquerda e o filtro à direita (o Como Funciona fica no título). */}
    <div className={`mb-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3`}>
      <button onClick={carregar} className={`justify-self-start rounded-lg border px-3 py-1.5 text-sm font-bold hover:brightness-110 focus-visible:outline-2 focus-visible:outline-cyan-400 ${naEdicao
        ? 'border-cyan-400/60 bg-gradient-to-r from-cyan-700 to-blue-700' : 'border-purple-400/60 bg-gradient-to-r from-purple-600 to-cyan-700'}`}>{t('revisao.atualizarLista')}</button>
      <span />
      <label className="flex items-center gap-2 justify-self-end text-sm">{t('revisao.exibir')} <select value={origem} onChange={e => setOrigem(e.target.value)} className="bg-[#0e0a1a] border border-purple-900 rounded p-1.5">
        <option value="salvos">{t('revisao.filtroSalvos')}</option>
        <option value="exportados">{t('revisao.filtroExportados')}</option>
      </select></label>
    </div>
    {/* Sempre presente (leitores de tela anunciam a mudança); vazio, não ocupa espaço. */}
    <p role="status" className={message ? 'mb-3 text-cyan-300' : ''}>{message}</p>
    {busy && <p role="status">{t('revisao.emAndamento')}</p>}
    {!clips.length && <p>{t('revisao.nenhum')}</p>}
    <div className="clip-gallery-grid">
      {(() => {
        // Salvos na mesma ordem da galeria: geração ou nota da IA, como estiver escolhido lá.
        const lista = clips.filter(c => origem === 'salvos' ? c.origens.includes('salvo') : !c.origens.includes('salvo'));
        return origem === 'salvos' && ordenarPorNota ? ordenarPelaNota(lista, c => detalhesClips[`/videos/${c.nome}`]) : lista;
      })().map(c => <article key={c.nome} data-renderizando={(c.id && c.id === renderizando) || undefined}
        className={`overflow-hidden rounded-xl border border-[#1f1633] bg-[#0e0a1a] transition-colors ${naEdicao ? 'hover:border-cyan-500/60' : 'hover:border-purple-500/60'} ${c.id && c.id === renderizando ? 'corte-renderizando' : ''}`}>
        <button disabled={!c.id || busy} onClick={() => abrir(c.id)} aria-label={t(`${pagina}.abrirDe`, { nome: c.nome })} className="block w-full focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-[-2px]">
          <ClipThumbnail src={`${MEDIA_BASE_URL}/${c.origens.includes('salvo') ? 'videos' : 'exportados'}/${encodeURIComponent(c.nome)}`} />
        </button>
        <div className="p-3">
          <div className="flex min-h-9 items-start justify-between gap-2">
            <p className="text-sm font-bold text-cyan-300">{clipIdentity(c.nome, t).titulo}</p>
            <CirculoNota nota={notaDoCorte(detalhesClips[`/videos/${c.nome}`])} t={t} />
          </div>
          <p className="text-[10px] text-slate-400">{clipIdentity(c.nome, t).sessao}</p>
          <p className="mt-1 truncate text-[10px] text-slate-400" title={c.nome}>{c.nome}</p>
          <p className="text-xs text-slate-400 my-2">{c.origens.map(o => t(`revisao.origens.${o}`)).join(' • ')}
            {c.efeitos > 0 && <span className="ml-2 rounded-full bg-cyan-500/20 px-1.5 py-px text-[10px] font-bold text-cyan-200">{t('edicao.comEfeitos', { total: c.efeitos })}</span>}</p>
          {c.id && c.id === renderizando && <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
            <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-cyan-300 motion-reduce:animate-none" />{t('revisao.renderizandoEste')}</p>}
          <button disabled={!c.id || busy} onClick={() => abrir(c.id)} className={`w-full rounded-lg px-2 py-2 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed ${naEdicao
            ? 'bg-gradient-to-r from-cyan-700 to-blue-700 hover:brightness-110' : 'bg-purple-700 hover:bg-purple-600'}`}>{c.id ? t(`${pagina}.abrir`) : t('revisao.semBase')}</button>
        </div>
      </article>)}
    </div>
    <dialog ref={modal} onCancel={e => { e.preventDefault(); fechar(); }} aria-labelledby="titulo-revisao"
      className={`m-auto overflow-y-auto rounded-2xl ${horizontal ? 'h-[96vh] max-h-[96vh] w-[98vw] max-w-none flex-col open:flex' : 'w-[97vw] max-w-[1440px] max-h-[95vh]'} border ${naEdicao ? 'border-cyan-500 shadow-cyan-950/60' : 'border-purple-500 shadow-purple-950/60'} bg-[#0e0a1a] text-white p-4 sm:p-6 shadow-2xl backdrop:bg-black/80`}>
      {corte && <>
        <div className="sticky -top-4 sm:-top-6 z-30 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 px-4 sm:px-6 pt-3 sm:pt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2 mb-5 border-b border-purple-800/60 bg-[#0e0a1a] pb-3">
          {/* Voltar à esquerda: fecha o editor (pergunta só se houver mudança não aplicada). */}
          <button type="button" onClick={fechar}
            className="flex items-center gap-1.5 justify-self-start rounded-lg border border-purple-400/50 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-purple-900/40 focus-visible:outline-2 focus-visible:outline-cyan-400">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 18l-6-6 6-6" /></svg>
            {t('revisao.voltar')}
          </button>
          <div className="flex flex-col items-center gap-1">
            <h3 id="titulo-revisao" className="text-base sm:text-lg font-bold leading-tight">{t(`${pagina}.janela`)}</h3>
            <button type="button" onClick={async () => { if (await fechar()) window.dispatchEvent(new CustomEvent('clippro:como-usar', { detail: pagina })); }} className="rounded-full border border-cyan-400/50 px-2.5 py-0.5 text-[11px] font-bold text-cyan-300 hover:bg-cyan-950/40">? {t('estudio.comoFuncionaPodcast')}</button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button disabled={busy} onClick={aplicar} className={`rounded-lg border px-3 py-2 text-xs sm:text-sm font-bold focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-40 ${naEdicao
              ? 'border-cyan-300/60 bg-gradient-to-r from-cyan-600 to-blue-600 hover:brightness-110' : 'border-purple-400/60 bg-purple-600 hover:bg-purple-500'}`}>{t(`${pagina}.aplicar`)}</button>
          </div>
        </div>
        <p role="status" className="text-cyan-300">{message}</p>
        {naEdicao ? (() => {
          // A Edição trabalha sobre o intervalo que a Revisão deixou; mudar o início e o fim é lá.
          const vale = totalNoIntervalo(corte.efeitos, corte.inicio_corte, corte.fim_corte);
          return <p className="mb-3 rounded-lg border border-cyan-400/35 bg-cyan-950/40 px-3 py-2 text-xs text-cyan-100">
            {t('edicao.intervalo', { inicio: decimal(corte.inicio_corte, 1), fim: decimal(corte.fim_corte, 1),
              duracao: decimal(corte.fim_corte - corte.inicio_corte, 1) })}
            {vale !== corte.efeitos.length && <> {t('edicao.foraDoIntervalo', { total: corte.efeitos.length - vale })}</>}
          </p>;
        })() : <>
          {/* Etapas do corte no topo: o vídeo e os limites ficam sempre à vista; embaixo troca só o painel.
              Os dois painéis continuam montados (escondidos), para não perder o que foi mexido. */}
          <EtapasCorte etapa={etapa} onEtapa={proxima => { if (proxima !== 'texto') player.current?.pause(); setEtapa(proxima); }}
            enquadramentoAlterado={enquadramentoAlterado} />
          {/* Os efeitos que o corte já tem continuam; quem mexe neles é a Edição de Cortes. */}
          {totalNoIntervalo(corte.efeitos, corte.inicio_corte, corte.fim_corte) > 0 &&
            <p className="mb-3 text-xs text-cyan-200">{t('revisao.temEfeitos', { total: totalNoIntervalo(corte.efeitos, corte.inicio_corte, corte.fim_corte) })}</p>}
        </>}
        <div className="flex flex-col gap-3">
          {!naEdicao && <>
          {/* Etapa Texto e título: um card só, com o título, a prévia vertical (o player do editor) e as legendas. */}
          <div id="etapa-texto" role="tabpanel" aria-labelledby="aba-etapa-texto" hidden={etapa !== 'texto'} className="min-w-0">
          <ReviewCutRange corte={corte} mediaUrl={`${API_BASE_URL}/revisao/clips/${corte.id}/original`}
            onPlayer={el => { player.current = el; }} onTime={setTime} aparencia={aparencia} enquadramento={enquadramento}
            onChange={(inicio, fim) => setCorte(prev => ({ ...prev, inicio_corte: inicio, fim_corte: fim }))}
            onAlturaLegenda={altura => setCorte(prev => ({ ...prev, altura_legenda: altura }))}
            titulo={<>
              {/* Título do corte, solto dentro do card da prévia (sem card próprio): vale com a legenda ligada ou
                  não; vazio, o corte sai sem título. */}
              <label className="block text-xs font-semibold text-cyan-200">
                <span className="flex items-center justify-between gap-2">{t('revisao.tituloVideo')}
                  <span className="font-mono font-normal text-slate-400">{corte.titulo.length}/{LIMITE_TITULO}</span></span>
                <input type="text" value={corte.titulo} maxLength={LIMITE_TITULO} placeholder={t('revisao.tituloPlaceholder')}
                  onChange={e => { const titulo = limparTitulo(e.target.value); setCorte(prev => ({ ...prev, titulo })); }}
                  className="mt-1 w-full rounded-lg border border-purple-500/60 bg-[#090612] px-2 py-2 text-sm text-white outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30" />
                <span className={`mt-1 block font-normal ${aparencia && !aparencia.mostrar_titulo ? 'text-amber-300' : 'text-slate-400'}`}>
                  {t(aparencia && !aparencia.mostrar_titulo ? 'revisao.tituloDesligado' : 'revisao.tituloDica')}
                </span>
              </label>
              <p className="text-xs leading-relaxed text-slate-400">{t('revisao.previaVerticalDica')}</p>
              {aparencia && !aparencia.mostrar_titulo && <p className="text-xs text-amber-300">{t('revisao.previaSemTitulo')}</p>}
              {/* Posição da legenda só neste corte: arrastada na prévia; o resto da aparência segue a Marca. */}
              {aparencia && aparencia.mostrar_legenda !== false && <div data-testid="posicao-legenda-corte" className="text-xs leading-relaxed">
                <p className="font-semibold text-cyan-200">{t('revisao.posicaoLegenda')}
                  {corte.altura_legenda != null && <span className="font-normal text-amber-300"> · {t('revisao.alterado')}</span>}</p>
                <p className="text-slate-400">{t(corte.altura_legenda == null ? 'revisao.posicaoLegendaMarca' : 'revisao.posicaoLegendaCorte',
                  { altura: Math.round(corte.altura_legenda ?? 0) })}</p>
                {corte.altura_legenda != null && <button type="button" onClick={() => setCorte(prev => ({ ...prev, altura_legenda: null }))}
                  className="mt-1 rounded text-cyan-300 underline underline-offset-2 hover:text-cyan-100 focus-visible:outline-2 focus-visible:outline-cyan-400">{t('revisao.voltarPadraoMarca')}</button>}
              </div>}
              <details className="shrink-0 text-xs text-slate-300">
                <summary className="cursor-pointer text-cyan-200">{t('revisao.aparenciaTitulo')}</summary>
                <p className="mt-2 leading-relaxed">{aparencia ? resumoLegenda(aparencia, t)
                  : t(erroAparencia ? 'revisao.aparenciaIndisponivel' : 'revisao.aparenciaCarregando')}</p>
              </details>
            </>}
            legendas={<>
              <h4 className="mb-2 shrink-0 text-sm font-bold text-purple-200">{t('revisao.textoSincronizacao')}</h4>
              <div className="min-h-0 flex-1 overflow-y-auto space-y-2 pr-2">
              {corte.legendas.map((g,i) => <div key={i} className={`rounded-xl border p-2 ${atual === g ? 'border-cyan-400 bg-cyan-950/30' : 'border-purple-700/60 bg-[#151024]'}`}>
                <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-200">
                  <p className="mr-auto font-bold uppercase tracking-wide text-cyan-300">{t('revisao.legenda', { numero: i + 1 })}</p>
                  <label className="flex items-center gap-1.5">{t('revisao.inicio')}<TempoLegenda label={t('revisao.inicioDe', { numero: i + 1 })} value={g.start} onChange={value => alterar(i,'start',value)} /></label>
                  <label className="flex items-center gap-1.5">{t('revisao.fim')}<TempoLegenda label={t('revisao.fimDe', { numero: i + 1 })} value={g.end} onChange={value => alterar(i,'end',value)} /></label>
                </div>
                <div className="mb-1.5 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] items-stretch gap-1.5">
                  <button className="rounded-lg border border-purple-400/60 bg-purple-900 px-2 py-1.5 text-xs font-semibold hover:bg-purple-700 focus-visible:outline-2 focus-visible:outline-cyan-400" onClick={() => alterar(i, 'start', Number(player.current.currentTime.toFixed(2)))}>{t('revisao.inicioAqui')}</button>
                  <button className="rounded-lg border border-purple-400/60 bg-purple-900 px-2 py-1.5 text-xs font-semibold hover:bg-purple-700 focus-visible:outline-2 focus-visible:outline-cyan-400" onClick={() => alterar(i, 'end', Number(player.current.currentTime.toFixed(2)))}>{t('revisao.fimAqui')}</button>
                  <button title={t('revisao.ouvir')} aria-label={t('revisao.ouvir')} className="flex min-w-8 items-center justify-center rounded-lg border border-cyan-400/60 bg-cyan-950 px-1.5 py-1.5 text-cyan-200 hover:bg-cyan-900 focus-visible:outline-2 focus-visible:outline-cyan-400" onClick={() => { player.current.currentTime = g.start; player.current.play().catch(() => {}); }}>
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                      <path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" />
                    </svg>
                  </button>
                  <button className="ml-1 rounded-lg border border-rose-400/50 bg-rose-950/60 px-2 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-900 focus-visible:outline-2 focus-visible:outline-rose-400" onClick={() => setCorte(prev => ({ ...prev, legendas: prev.legendas.filter((_,n) => n !== i) }))}>{t('revisao.excluir')}</button>
                </div>
                <label className="block text-xs font-semibold text-purple-200">{t('revisao.texto')}
                  <textarea rows={1} aria-label={t('revisao.textoDe', { numero: i + 1 })} maxLength={500} value={g.text} onChange={e => alterar(i,'text',e.target.value.replace(/[\r\n]+/g, ' '))} className="mt-1 w-full resize-y rounded-lg border border-purple-500/60 bg-[#090612] px-2 py-2 text-sm leading-5 text-white outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30" />
                </label>
              </div>)}
              <button className="w-full rounded-lg border border-dashed border-cyan-400/70 bg-cyan-950/40 px-4 py-3 text-sm font-semibold text-cyan-200 hover:bg-cyan-900/50 focus-visible:outline-2 focus-visible:outline-cyan-400" onClick={() => setCorte(prev => ({ ...prev, legendas: [...prev.legendas, { start: time, end: Math.min(prev.duracao,time+1), text: t('revisao.novaLegenda') }].sort((a,b) => a.start-b.start) }))}>+ {t('revisao.adicionar')}</button>
              </div>
            </>} />
          </div>
          {horizontal ? (
            <section id="etapa-enquadramento" role="tabpanel" aria-labelledby="aba-etapa-enquadramento" hidden={etapa !== 'enquadramento'}
              ref={quadroRef}
              className="review-editor-panel min-w-0 gap-2 rounded-xl border border-purple-500/50 bg-purple-950/20 p-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <h4 className="text-base font-bold text-purple-200">
                  {t('revisao.enquadramento')}
                  {enquadramentoAlterado && <span className="ml-2 text-xs font-normal text-cyan-300">· {t('revisao.enquadramentoAlterado')}</span>}
                </h4>
                <label className="flex items-center gap-2 text-sm text-slate-200">
                  <input type="checkbox" checked={enquadramento.ativo} className="accent-cyan-400 h-4 w-4"
                    onChange={e => alterarEnquadramento({ ...enquadramento, ativo: e.target.checked })} />
                  {t('revisao.webcamNoCorte')}
                </label>
                <button type="button" disabled={!enquadramentoAlterado}
                  onClick={() => { setEnquadramento(configParaEnquadramento(corte.config)); setEnquadramentoAlterado(false); }}
                  className="ml-auto text-xs text-cyan-300 hover:text-cyan-200 disabled:opacity-40 disabled:cursor-default">{t('revisao.desfazerEnquadramento')}</button>
              </div>
              <p className="text-[11px] leading-snug text-slate-400">{t('revisao.dicaEnquadramento')}</p>
              {/* O Estúdio fica com a largura que o tamanho dele pede, centralizado no card. */}
              <div className="mx-auto flex min-h-0 w-full flex-1 flex-col gap-2 text-slate-200" style={{ maxWidth: larguraEditor || undefined }}>
                <EditorEnquadramento value={enquadramento} onChange={alterarEnquadramento}
                  mediaUrl={`${API_BASE_URL}/revisao/clips/${corte.id}/original`} isVideo
                  hasMediaError={erroOriginal} onMediaError={() => setErroOriginal(true)}
                  horizontal larguraMaxima={larguraQuadro ? larguraQuadro - 24 : 800} onLargura={setLarguraEditor} />
              </div>
            </section>
          ) : (
            <div id="etapa-enquadramento" role="tabpanel" aria-labelledby="aba-etapa-enquadramento" hidden={etapa !== 'enquadramento'}
              className="min-w-0">
              <section className="review-editor-panel review-framing-panel rounded-xl border border-purple-500/50 bg-purple-950/20 p-3 sm:p-4">
                <h4 className="text-center text-base font-bold text-purple-200">
                  {t('revisao.enquadramento')}
                  {enquadramentoAlterado && <span className="ml-2 text-xs font-normal text-cyan-300">· {t('revisao.enquadramentoAlterado')}</span>}
                </h4>
                <div className="review-framing-body mt-2 min-h-0 flex-1 flex flex-col gap-1.5 text-slate-200">
                  <p className="text-xs text-slate-300">{t('revisao.dicaEnquadramento')}</p>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={enquadramento.ativo} className="accent-cyan-400 h-4 w-4"
                        onChange={e => alterarEnquadramento({ ...enquadramento, ativo: e.target.checked })} />
                      {t('revisao.webcamNoCorte')}
                    </label>
                    <button type="button" disabled={!enquadramentoAlterado}
                      onClick={() => { setEnquadramento(configParaEnquadramento(corte.config)); setEnquadramentoAlterado(false); }}
                      className="text-xs text-cyan-300 hover:text-cyan-200 disabled:opacity-40 disabled:cursor-default">{t('revisao.desfazerEnquadramento')}</button>
                  </div>
                  <EditorEnquadramento value={enquadramento} onChange={alterarEnquadramento}
                    mediaUrl={`${API_BASE_URL}/revisao/clips/${corte.id}/original`} isVideo
                    hasMediaError={erroOriginal} onMediaError={() => setErroOriginal(true)} />
                </div>
              </section>
            </div>
          )}
          </>}
          {/* Edição: player com a prévia instantânea, linha do tempo e biblioteca. */}
          {naEdicao && <section id="etapa-efeitos" aria-label={t('revisao.etapas.efeitos')} className="min-w-0">
            <ReviewEfeitos corte={corte} mediaUrl={`${API_BASE_URL}/revisao/clips/${corte.id}/original`} visivel
              efeitos={corte.efeitos} onChange={efeitos => setCorte(prev => ({ ...prev, efeitos }))} />
          </section>}
        </div>
      </>}
    </dialog>
  </section>
  </>;
}
