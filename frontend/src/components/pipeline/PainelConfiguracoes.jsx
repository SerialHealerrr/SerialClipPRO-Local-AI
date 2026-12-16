import React from 'react';
import { YouTubeIcon, TwitchIcon, KickIcon, FolderIcon, GlobeIcon, ClickCursorIcon } from '../icons/Icons';
import { useDialog } from '../layout/useDialog';
import { apiFetch, escolherVideo } from '../../api';
import { useI18n } from '../../i18n/useI18n';
import { IDIOMAS as IDIOMAS_INTERFACE, traduzir } from '../../i18n/traduzir';
import { usePreferencia, so } from '../../preferencias';
// Idiomas que o Whisper reconhece na live (os nomes ficam em pipeline.idiomasLive.*) e plataformas de link.
import { IDIOMAS_LIVE, MODOS_CURADORIA, PLATAFORMAS_LINK, plataformaDoLink } from '../../opcoesPipeline';
import { MeusTrechos } from './MeusTrechos';
import { estiloModo } from './coresModo';

// Pontos de partida editáveis (pipeline.presets.*). A IA recebe o texto como prioridade, não como molde.
const PRESETS = ['nenhum', 'mmorpg', 'fps', 'chatting', 'podcast'];

const BORDAS_PLATAFORMA = { youtube: 'border-red-500/40 hover:border-red-400/70', twitch: 'border-purple-400/40 hover:border-purple-300/70', kick: 'border-[#53fc18]/35 hover:border-[#53fc18]/65' };

const ICONES_PLATAFORMA = { youtube: YouTubeIcon, twitch: TwitchIcon, kick: KickIcon };

const PLATAFORMAS = [
  { id: 'youtube', nome: 'YouTube', exemplo: 'https://www.youtube.com/watch?v=...' },
  { id: 'twitch', nome: 'Twitch', exemplo: 'https://www.twitch.tv/videos/...' },
  { id: 'kick', nome: 'Kick', exemplo: 'https://kick.com/canal/videos/...' },
];

// O foco fica salvo entre execuções e pode ter sido escrito no outro idioma da interface.
function presetDoFoco(foco) {
  return PRESETS.find(chave => IDIOMAS_INTERFACE.some(({ id }) => traduzir(id, `pipeline.presets.${chave}.texto`) === foco))
    ?? 'personalizado';
}

// Painel 1: o vídeo de entrada, quantos cortes, como escolher e os botões Iniciar e Parar.
export function PainelConfiguracoes({
  modoInput, setModoInput, entrada, setEntrada, carregandoPreview,
  maxCortes, setMaxCortes, ignorarInicio, setIgnorarInicio,
  modoCuradoria, setModoCuradoria, termosJogo, setTermosJogo,
  idioma, setIdioma, foco, setFoco, limiteAmostras, setLimiteAmostras,
  carregando, iniciar, statusInfo, manual,
  // 'tudo' = o painel completo; 'origem', 'analise' e 'acoes' = um passo do Pipeline em etapas.
  parte = 'tudo',
  // Painel completo: a altura do card com as seções fechadas (a do Modo Estúdio) e se há seção aberta.
  onAlturaFechada, onExpandido,
}) {
  // "Eu marco os trechos": a IA não escolhe; o limite de cortes, o foco e a abertura não se aplicam.
  const marcaManual = modoCuradoria === 'manual' && Boolean(manual);
  const { notify } = useDialog();
  const { t } = useI18n();
  const presetAtual = presetDoFoco(foco);
  const resumoAvancado = [
    // O idioma aparece sempre: é o ajuste que mais muda o resultado (legendas e curadoria).
    t(`pipeline.idiomaCurto.${idioma}`),
    !marcaManual && foco.trim() && (presetAtual === 'personalizado' ? t('pipeline.resumo.focoPersonalizado')
      : t('pipeline.resumo.foco', { nome: t(`pipeline.presets.${presetAtual}.rotulo`) })),
    termosJogo.trim() && t('pipeline.resumo.termos'),
    !marcaManual && Number(ignorarInicio) > 0 && t('pipeline.resumo.abertura', { segundos: Number(ignorarInicio) }),
  ].filter(Boolean).join(' · ');
  // Seções que abrem no card. Controladas aqui para a página se ajustar no mesmo quadro em que elas abrem.
  const [abertas, setAbertas] = React.useState({ analise: false, avancadas: false });
  const expandido = abertas.avancadas || (abertas.analise && modoCuradoria === 'hibrido');
  const alternar = secao => evento => {
    evento.preventDefault();
    setAbertas(atual => ({ ...atual, [secao]: !atual[secao] }));
  };
  const cartaoRef = React.useRef(null);
  // Só mede com tudo fechado: aberto, o card cresce sozinho e o Modo Estúdio fica como está.
  React.useLayoutEffect(() => {
    const elemento = cartaoRef.current;
    if (expandido || !onAlturaFechada || !elemento || typeof ResizeObserver === 'undefined') return undefined;
    const medir = () => onAlturaFechada(elemento.offsetHeight);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [expandido, onAlturaFechada]);
  React.useLayoutEffect(() => {
    onExpandido?.(expandido);
    return () => onExpandido?.(false);
  }, [expandido, onExpandido]);
  const [selecionandoArquivo, setSelecionandoArquivo] = React.useState(false);
  const entradas = React.useRef({ arquivo: '', url: '' });
  // A plataforma do último link fica lembrada: quem faz live na Twitch não precisa trocar a cada vez.
  const [plataformaEscolhida, setPlataformaEscolhida] = usePreferencia('clippro_pipeline_plataforma', 'youtube',
    so.opcao(PLATAFORMAS_LINK));
  const links = React.useRef({ youtube: '', twitch: '', kick: '' });
  const plataforma = (modoInput === 'url' && plataformaDoLink(entrada)) || plataformaEscolhida;
  const origem = PLATAFORMAS.find(item => item.id === plataforma);
  function trocarPlataforma(nova) {
    if (nova === plataforma) return;
    links.current[plataforma] = entrada;
    setPlataformaEscolhida(nova);
    setEntrada(links.current[nova]);
  }
  function trocarModo(modo) {
    if (modo === modoInput) return;
    entradas.current[modoInput] = entrada;
    setEntrada(entradas.current[modo]);
    setModoInput(modo);
  }
  async function selecionarArquivo() {
    if (selecionandoArquivo) return;
    setSelecionandoArquivo(true);
    try {
      const caminho = await escolherVideo();
      if (caminho) setEntrada(caminho);
    } catch (erro) {
      notify(t('pipeline.erroSelecionar', { erro: erro.message }));
    } finally {
      setSelecionandoArquivo(false);
    }
  }
  // Função para lidar com a paragem forçada do pipeline
  const pararPipeline = async () => {
    try {
      const res = await apiFetch('/stop-pipeline', {
        method: 'POST',
      });
      if (res.ok) {
        console.log("Cancelamento solicitado.");
        // O polling acompanha o encerramento real da execução.
      }
    } catch (err) {
      notify(t('pipeline.erroCancelar', { erro: err.message }));
    }
  };

  const botaoComoFunciona = (
    <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('clippro:como-usar', { detail: marcaManual ? 'trechos' : 'curadoria' }))}
      className={`shrink-0 whitespace-nowrap rounded-full border border-cyan-400/50 px-2 py-0.5 text-[11px] font-bold text-cyan-300 hover:bg-cyan-950/40`}>
      ? {t('estudio.comoFuncionaPodcast')}
    </button>
  );
  // Peças do painel: o painel completo usa todas; o Pipeline em etapas usa uma parte por passo.
  const chaveFonte = <>
          <div className={`flex shrink-0 whitespace-nowrap bg-[#05070b] rounded-lg border border-[#1b1528] gap-0.5 p-0.5`}>
            <button 
              disabled={selecionandoArquivo} onClick={() => trocarModo('arquivo')}
              className={`px-1.5 py-1 rounded-md text-[12px] font-medium transition-all ${modoInput === 'arquivo' ? 'bg-[#9333ea] text-white font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              <span className="flex items-center justify-center gap-1.5"><FolderIcon metallic className="h-4 w-4 shrink-0" />{t('pipeline.arquivo')}</span>
            </button>
            <button 
              disabled={selecionandoArquivo} onClick={() => trocarModo('url')}
              className={`px-1.5 py-1 rounded-md text-[12px] font-medium transition-all ${modoInput === 'url' ? 'bg-[#9333ea] text-white font-bold' : 'text-slate-400 hover:text-white'}`}
            >
              <span className="flex items-center justify-center gap-1.5"><GlobeIcon metallic className="h-4 w-4 shrink-0" />{t('pipeline.link')}</span>
            </button>
          </div>
  </>;
  const fontes = <>
        <div className="grid min-w-0">
          <div aria-hidden={modoInput !== 'arquivo'} inert={modoInput !== 'arquivo'} data-active={modoInput === 'arquivo'} className={`pipeline-source-panel flex min-w-0 flex-col gap-2 relative mb-2`}>
            <div className="flex items-center gap-3">
            <button type="button" onClick={selecionarArquivo} disabled={selecionandoArquivo}
              title={entrada || t('pipeline.selecionarNoComputador')}
              className="w-fit min-w-0 bg-[#0e0a1a] border border-purple-500/60 rounded-xl px-3 py-2.5 text-sm text-left text-white hover:bg-purple-950 focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-50">
              <span className="flex items-center gap-2 font-semibold text-cyan-200"><FolderIcon metallic className="h-4 w-4 shrink-0" />{selecionandoArquivo ? t('pipeline.aguardandoSelecao') : entrada ? t('pipeline.trocarVideo') : t('pipeline.selecionarVideo')}</span>
            </button>
            <ClickCursorIcon metallic className="h-6 w-6 shrink-0" />
            {/* Selo "informado", ao lado do botão. */}
            <div className="ml-auto">
                {entrada && (
                <div className="flex items-center gap-1 bg-[#b3ff33]/10 border border-[#b3ff33]/30 px-2 py-0.5 rounded-full" title={t('pipeline.caminhoInformado')}>
                  <span className="w-3.5 h-3.5 rounded-full bg-[#b3ff33] flex items-center justify-center text-black text-[9px] font-bold">✓</span>
                  <span className="text-[9px] font-mono text-[#b3ff33]">{t('pipeline.informado')}</span>
                </div>
              )}
            </div>
            </div>
            {entrada && <span title={entrada} className="block truncate text-xs text-slate-300">{entrada}</span>}
            <span className="text-sm text-slate-400">{t('pipeline.dicaArquivo')}</span>
          </div>
          <div aria-hidden={modoInput !== 'url'} inert={modoInput !== 'url'} data-active={modoInput === 'url'} className={`pipeline-source-panel flex min-w-0 flex-col gap-2 relative mb-2`}>
            <div role="group" aria-label={t('pipeline.plataforma')} className={`flex gap-1 rounded-xl border border-purple-800/60 bg-[#05070b] p-1`}>
              {PLATAFORMAS.map(item => <button key={item.id} type="button" aria-pressed={plataforma === item.id}
                onClick={() => trocarPlataforma(item.id)}
                className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border ${BORDAS_PLATAFORMA[item.id]} px-2 py-1.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-cyan-400 ${plataforma === item.id ? 'bg-gradient-to-r from-purple-800/60 to-cyan-800/60 text-white' : 'text-slate-400 hover:text-white'}`}>
                {React.createElement(ICONES_PLATAFORMA[item.id], { metallic: true, className: 'h-4 w-4 shrink-0 drop-shadow-[0_1px_1px_#0009]' })}
                {item.nome}
              </button>)}
            </div>
            {/* O aviso e o selo ficam dentro do campo, à direita: o campo cola nas plataformas. */}
            <div className="pointer-events-none absolute right-3 bottom-3 z-10 flex h-5 items-center gap-2">
              <label htmlFor="url-pipeline" className="sr-only">{t('pipeline.urlPlataforma', { plataforma: origem.nome })}</label>
              {carregandoPreview && <span className="text-[10px] font-mono text-amber-400 animate-pulse">({t('pipeline.carregandoPreview')})</span>}
              {entrada && !carregandoPreview && (
                <div className="flex items-center gap-1 bg-[#b3ff33]/10 border border-[#b3ff33]/30 px-2 py-0.5 rounded-full" title={t('pipeline.urlInformada')}>
                  <span className="w-3.5 h-3.5 rounded-full bg-[#b3ff33] flex items-center justify-center text-black text-[9px] font-bold">✓</span>
                  <span className="text-[9px] font-mono text-[#b3ff33]">{t('pipeline.informada')}</span>
                </div>
              )}
            </div>
            <input 
              id="url-pipeline"
              type="text" 
              value={entrada} 
              onChange={e => {
                const valor = e.target.value;
                const reconhecida = plataformaDoLink(valor);
                if (reconhecida) setPlataformaEscolhida(reconhecida);
                links.current[reconhecida || plataforma] = valor;
                setEntrada(valor);
              }}
              placeholder={origem.exemplo}
              className={`w-full bg-[#0e0a1a] border border-[#1f1633] rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#9333ea] pr-28`}
            />
            {/* Sem dica embaixo: o exemplo de link já está dentro do campo. */}
          </div>
        </div>
  </>;
  // Modo manual: no lugar do limite de cortes, os trechos marcados (cada um vira um corte). Nas etapas,
  // os trechos ficam numa coluna própria do passo ③ (PipelineEmEtapas), não aqui.
  const quantidade = <>
        {marcaManual && parte === 'tudo' && <MeusTrechos entrada={entrada} modoInput={modoInput} trechos={manual.trechos} setTrechos={manual.setTrechos}
          juntar={manual.juntar} setJuntar={manual.setJuntar} videos={manual.videos} setVideos={manual.setVideos}
          carregando={carregando} aberto={manual.aberto} setAberto={manual.setAberto} />}
        {/* O título fica só para leitores de tela e o "Até N cortes" vai ao lado da barra. */}
        {!marcaManual && <div className="flex flex-col gap-2 mb-4">
          <div className="sr-only">
            <label htmlFor="limite-cortes" className="text-slate-400 font-medium text-sm">{t('pipeline.limiteCortes')}</label>
          </div>
          <div className="flex items-center gap-3">
            {/* Mesmo controle dos outros sliders (BrandRange), com a barra inteira em azul-claro. */}
            <div className={`brand-range brand-range--azul min-w-0 flex-1`} style={{ '--range-progress': `${(Number(maxCortes) - 1) / 49 * 100}%` }}>
              <div className="brand-range__track">
                <div className="brand-range__fill" />
                <input type="range" id="limite-cortes" min="1" max="50" value={maxCortes}
                  aria-valuetext={t('pipeline.ateCortes', { total: maxCortes })}
                  onChange={(e) => setMaxCortes(e.target.value)} />
              </div>
              <div className="brand-range__ticks" aria-hidden="true">{[1, 13, 25, 38, 50].map(n => <span key={n}>{n}</span>)}</div>
            </div>
            <span className="shrink-0 font-mono text-xs text-[#b3ff33] font-bold whitespace-nowrap">{t('pipeline.ateCortes', { total: maxCortes })}</span>
          </div>
        </div>}
  </>;
  const dicasModo = <>
      {/* No painel completo, o quadro dos trechos já explica o Meus trechos; nas etapas a dica aparece aqui. */}
      <label className={`text-sm text-slate-400 flex flex-col gap-1 ${modoCuradoria === 'contexto' || (marcaManual && parte !== 'tudo') ? 'mb-3' : ''}`}>
        {modoCuradoria === 'contexto' && <span className="text-sm">{t('pipeline.dicaContexto')}</span>}
        {marcaManual && parte !== 'tudo' && <span className="text-sm">{t('pipeline.dicaManual')}</span>}
      </label>
  </>;
  const analiseAvancada = <>
      {modoCuradoria === 'hibrido' && <details open={abertas.analise} className="text-sm text-slate-400 mb-3 border border-[#1f1633] rounded-lg p-3">
        <summary onClick={alternar('analise')} className="cursor-pointer font-medium text-slate-300">{t('pipeline.analiseAvancada')}</summary>
        <label className="mt-3 flex flex-col gap-2">
          {t('pipeline.limiteAmostras')}
          <input type="number" min="10" max="80" value={limiteAmostras} disabled={carregando}
            onChange={e => setLimiteAmostras(e.target.value)} className="bg-[#0e0a1a] border border-[#1f1633] rounded p-2" />
          <span>{t('pipeline.dicaAmostras')}</span>
          <span>{t('pipeline.dicaMinutos', { minutos: Number(limiteAmostras) * 1.5 })}</span>
        </label>
      </details>}
  </>;
  const avancadas = <>
      {/* Idioma e foco ficam salvos entre execuções: o título mostra o idioma e o que está fora do padrão. */}
      <details open={abertas.avancadas} className="text-sm text-slate-400 mb-3 border border-[#1f1633] rounded-lg p-3">
        <summary onClick={alternar('avancadas')} className="cursor-pointer font-medium text-slate-300">
          {t('pipeline.configuracoesAvancadas')}
          {resumoAvancado && <span className="ml-2 text-xs font-normal text-cyan-300/80">· {resumoAvancado}</span>}
        </summary>
        <div className="mt-3 flex flex-col">
      <label className="text-sm text-slate-400 mb-3 flex flex-col gap-1">
        {t('pipeline.idiomaLive')}
        <select value={idioma} onChange={e => setIdioma(e.target.value)} disabled={carregando}
          className="bg-[#0e0a1a] border border-[#1f1633] rounded p-2">
          {IDIOMAS_LIVE.map(codigo => <option key={codigo} value={codigo}>{t(`pipeline.idiomasLive.${codigo}`)}</option>)}
        </select>
        <span>{t('pipeline.dicaIdiomaLive')}</span>
      </label>
      {!marcaManual && <label className="text-sm text-slate-400 mb-3 flex flex-col gap-1">
        {t('pipeline.oQueProcurar')}
        <select value={presetAtual} disabled={carregando}
          onChange={e => { if (e.target.value !== 'personalizado') setFoco(t(`pipeline.presets.${e.target.value}.texto`)); }}
          className="bg-[#0e0a1a] border border-[#1f1633] rounded p-2">
          {PRESETS.map(chave => <option key={chave} value={chave}>{t(`pipeline.presets.${chave}.rotulo`)}</option>)}
          {presetAtual === 'personalizado' && <option value="personalizado">{t('pipeline.personalizado')}</option>}
        </select>
        <textarea value={foco} onChange={e => setFoco(e.target.value)} maxLength={500} disabled={carregando} rows={2}
          placeholder={t('pipeline.placeholderFoco')}
          className="bg-[#0e0a1a] border border-[#1f1633] rounded p-2" />
        <span>{t('pipeline.dicaFoco')}</span>
      </label>}
      <label className="text-sm text-slate-400 mb-3 flex flex-col gap-1">
        {t('pipeline.termos')}
        <input value={termosJogo} onChange={e => setTermosJogo(e.target.value)} maxLength={500} disabled={carregando}
          placeholder={t('pipeline.placeholderTermos')}
          className="bg-[#0e0a1a] border border-[#1f1633] rounded p-2" />
      </label>
      {!marcaManual && <label className="text-sm text-slate-400 mb-3 flex flex-col gap-1">
        {t('pipeline.ignorarAbertura')}
        <input type="number" min="0" value={ignorarInicio}
          onChange={e => setIgnorarInicio(e.target.value)}
          className="bg-[#0e0a1a] border border-[#1f1633] rounded p-2" />
        <span>{t('pipeline.dicaAbertura')}</span>
      </label>}
        </div>
      </details>
  </>;
  const botoes = <>
      {/* BOTÕES DE CONTROLE: INICIAR E PARAR */}
      <div className="flex flex-col gap-2.5 mt-2">
        <button 
          onClick={iniciar}
          disabled={carregando}
          // Na cor do modo escolhido (as variáveis vêm de estiloModo, no card ou nas etapas).
          className={`w-full font-black py-3 rounded-xl transition-all flex items-center justify-center gap-2 uppercase text-sm tracking-wider ${carregando
            ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
            : 'bg-[linear-gradient(90deg,var(--cor),var(--cor2))] text-[#05070b] shadow-[0_0_20px_-4px_var(--brilho)] hover:brightness-110 cursor-pointer'}`}
        >
          {carregando ? t('pipeline.processando') : t('pipeline.iniciar')}
        </button>

        <button 
          onClick={pararPipeline}
          disabled={!carregando || statusInfo.cancelando}
          className={`w-full font-bold py-2.5 rounded-xl transition-all uppercase text-xs tracking-wider flex items-center justify-center gap-1.5 ${
            carregando 
              ? 'bg-gradient-to-r from-red-600 via-rose-600 to-orange-600 text-white shadow-[0_0_15px_rgba(239,68,68,0.5)] cursor-pointer hover:opacity-90' 
              : 'bg-gradient-to-r from-red-950/40 via-rose-950/30 to-zinc-900/50 text-slate-500 border border-red-900/20 opacity-40 cursor-not-allowed shadow-none'
          }`}
        >
          🛑 {t('pipeline.parar')}
        </button>
      </div>
  </>;

  const cartao = 'min-w-0 bg-[#0a0712] border border-[#1b1528] p-4 rounded-2xl shadow-xl relative overflow-hidden';
  if (parte === 'origem') return <div className={`${cartao} flex flex-col gap-3`}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">{t('pipeline.etapas.origem.titulo')}</h2>
      {chaveFonte}
    </div>
    <p className="text-sm text-slate-400">{t('pipeline.etapas.origem.dica')}</p>
    {fontes}
  </div>;
  if (parte === 'analise') return <div className={`${cartao} flex flex-col`}>
    <h2 className="mb-1 text-sm font-bold uppercase tracking-wider text-slate-200">{t('pipeline.selecaoCortes')}</h2>
    <div className="mb-4 flex items-center gap-2">
      <p className="text-sm text-slate-400">{t('pipeline.etapas.analise.dica')}</p>
      {botaoComoFunciona}
    </div>
    <CartoesModo modoCuradoria={modoCuradoria} setModoCuradoria={setModoCuradoria} carregando={carregando} />
    <div className="mt-4">{quantidade}</div>
    {dicasModo}
    {analiseAvancada}
    {avancadas}
  </div>;
  if (parte === 'acoes') return <div style={estiloModo(modoCuradoria)} className="flex flex-col gap-2.5">{botoes}</div>;

  // Em tela larga o card tem a própria altura (no mínimo 470 px, a do Modo Estúdio) e só ele cresce ao abrir
  // uma seção; nas menores, estica até a altura da linha. O carrossel de modos fica acima da grade
  // (PipelineTab); o contorno do card e o Iniciar ficam na cor do modo.
  return (
    <div ref={cartaoRef} data-card="pipeline" style={estiloModo(modoCuradoria)} className={`min-w-0 p-4 rounded-2xl relative overflow-hidden border-2 border-transparent self-stretch xl:self-start xl:min-h-[470px] xl:col-start-1 xl:row-start-2 ${expandido ? 'xl:row-span-2' : ''} flex flex-col justify-between [background:linear-gradient(#0a0712,#0a0712)_padding-box,linear-gradient(135deg,var(--cor),var(--cor2))_border-box] shadow-[0_0_28px_-8px_var(--brilho)]`}>
      <div>
        {/* Quebra de linha: em janelas estreitas o seletor Arquivo | Link desce para
            baixo do título em vez de ser cortado pela borda do card (overflow-hidden). */}
        <div className={`flex flex-wrap justify-between items-center border-b border-[#1b1528] pb-3 mb-4 gap-y-2 gap-x-1.5`}>
          {/* O título fica só para leitores de tela; a Seleção dos cortes está no carrossel, acima do card. */}
          <div className="flex items-center gap-1.5">
            <h2 className="sr-only">{t('pipeline.configuracoes')}</h2>
            {botaoComoFunciona}
          </div>
          {chaveFonte}
        </div>
        {fontes}
        {/* A parte que muda com o modo fica na mesma célula que as silhuetas dos outros modos (invisíveis):
            a célula tem a altura do maior em qualquer largura, então trocar de modo no carrossel não muda a
            altura do card, e as avançadas e o Iniciar ficam no mesmo lugar. */}
        <div data-parte-do-modo className="grid [&>*]:[grid-area:1/1]">
          <div>
            {quantidade}
            {dicasModo}
            {analiseAvancada}
          </div>
          <SilhuetasModos t={t} />
        </div>
      </div>
      <div>
        {avancadas}
        {botoes}
      </div>
    </div>
  );
}

// Texto só para ocupar o espaço: vem de um atributo e é desenhado pelo CSS, então não entra no texto da
// página (nem em buscas por texto) e o leitor de tela não o lê (a silhueta inteira é aria-hidden).
const ocupa = (texto, classe = '') => <span data-texto={texto} className={`block ${classe} before:content-[attr(data-texto)]`} />;

/** Silhuetas da parte de cada modo no card: as mesmas caixas e os mesmos textos, sem nada clicável. */
function SilhuetasModos({ t }) {
  const barra = <div className="mb-4 h-[46px]" />;
  return <div aria-hidden="true" inert className="invisible pointer-events-none grid [&>*]:[grid-area:1/1]">
    {/* Aprofundado: a barra e a dica. */}
    <div>{barra}{ocupa(t('pipeline.dicaContexto'), 'mb-3 text-sm')}</div>
    {/* Híbrido: a barra e a Análise avançada fechada. */}
    <div>{barra}<div className="mb-3 rounded-lg border p-3 text-sm">{ocupa(t('pipeline.analiseAvancada'), 'font-medium')}</div></div>
    {/* Meus trechos: o quadro com o botão, a contagem e a dica. */}
    <div className="mb-3 flex flex-col gap-2 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {ocupa(t('pipeline.manual.marcar'), 'shrink-0 rounded-lg border px-3 py-2 text-xs font-bold')}
        {ocupa(t('pipeline.manual.resumo', { total: 0 }), 'text-sm font-semibold')}
      </div>
      {ocupa(t('pipeline.manual.dicaCard'), 'text-xs leading-snug')}
    </div>
  </div>;
}

/** Seleção dos cortes nas etapas: os quatro modos à vista, cada um com uma linha do que faz. */
function CartoesModo({ modoCuradoria, setModoCuradoria, carregando }) {
  const { t } = useI18n();
  return <div role="radiogroup" aria-label={t('pipeline.selecaoCortes')} className="grid gap-2 sm:grid-cols-2">
    {MODOS_CURADORIA.map(modo => {
      const ativo = modoCuradoria === modo;
      return <button key={modo} type="button" role="radio" aria-checked={ativo} disabled={carregando} onClick={() => setModoCuradoria(modo)}
        className={`flex flex-col gap-1 rounded-xl border p-3 text-left transition focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-50 ${ativo
          ? 'border-cyan-400/70 bg-gradient-to-br from-purple-900/50 to-cyan-900/30'
          : 'border-[#1f1633] bg-[#0e0a1a] hover:border-purple-500/60'}`}>
        <span className={`text-sm font-bold ${ativo ? 'text-white' : 'text-slate-200'}`}>{t(`pipeline.modosCurtos.${modo}`)}</span>
        <span className="text-xs leading-snug text-slate-400">{t(`pipeline.etapas.modos.${modo}`)}</span>
      </button>;
    })}
  </div>;
}
