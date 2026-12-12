import { useDialog } from './components/layout/useDialog';
import React, { useState, useEffect, useRef } from 'react';

import { apiFetch } from './api';
import { useI18n, useTAtual } from './i18n/useI18n';

import { GalleryDialog } from './components/layout/GalleryDialog';
import { Header } from './components/layout/Header';
import { SeletorIdioma } from './components/layout/SeletorIdioma';
import { Notificacao } from './components/layout/Notificacao';
import { Footer } from './components/layout/Footer';
import { Tabs } from './components/layout/Tabs';
import { tamanho } from './tamanho';
import { usePreferencia, so } from './preferencias';
import { IDIOMAS_LIVE, LIMITE_AMOSTRAS, LIMITE_CORTES, MODOS_CURADORIA, ORIGENS, TAMANHO_TEXTO, trechosDoPedido } from './opcoesPipeline';
import { useEstadoOllama } from './useEstadoOllama';
import { PipelineTab } from './components/tabs/PipelineTab';
import { StepsTab } from './components/tabs/StepsTab';
import { SocialTab } from './components/tabs/SocialTab';
import { BrandTab } from './components/tabs/BrandTab';
import { ReviewTab } from './components/tabs/ReviewTab';
import { CopyrightTab } from './components/tabs/CopyrightTab';
import { GuideTab } from './components/tabs/GuideTab';
import { TituloCompacto } from './components/layout/TituloCompacto';
import { NovidadesTab } from './components/tabs/NovidadesTab';
import { TelaDeErro } from './components/layout/TelaDeErro';
import { BarraSuperior } from './components/layout/BarraSuperior';
import { BarraLateral } from './components/layout/BarraLateral';
import { ChaveCompacto } from './components/layout/ChaveCompacto';

// O preview do vídeo aberto no estúdio não entra na limpeza.
const consultaCache = entrada => entrada.trim() ? `?entrada=${encodeURIComponent(entrada.trim())}` : '';

const PAGINAS_SEM_TITULO = ['pipeline'];

function App() {
  const { notify, ask } = useDialog();
  const { t } = useI18n();
  const tAtual = useTAtual();
  const estadoOllama = useEstadoOllama();
  // Remove só o que nenhum corte usa; o preview do vídeo aberto no estúdio fica.
  async function limparCache() {
    const consulta = consultaCache(entrada);
    try {
      const dados = await (await apiFetch(`/revisao/cache${consulta}`)).json();
      const total = dados.bytes_bases + dados.bytes_temporarios + dados.bytes_registros + (dados.bytes_antigos || 0) + (dados.bytes_navegador || 0);
      setDescartavel(total);
      if (!total && !dados.bases) { notify(t('app.limparCacheVazio')); return; }
      // Cada linha só aparece quando há algo dela para apagar.
      const itens = [
        dados.bases && t('app.limparCacheBases', { bases: dados.bases, tamanho: tamanho(dados.bytes_bases) }),
        dados.bytes_temporarios && t('app.limparCacheTemporarios', { tamanho: tamanho(dados.bytes_temporarios) }),
        dados.bytes_registros && t('app.limparCacheRegistros', { tamanho: tamanho(dados.bytes_registros) }),
        dados.bytes_antigos && t('app.limparCacheAntigos', { tamanho: tamanho(dados.bytes_antigos) }),
        dados.bytes_navegador && t('app.limparCacheNavegador', { tamanho: tamanho(dados.bytes_navegador) }),
      ].filter(Boolean).join('');
      if (!await ask(t('app.limparCachePergunta', { total: tamanho(total), mantidas: dados.mantidas, itens }),
        t('app.limparCacheTitulo'))) return;
      const resultado = await (await apiFetch(`/revisao/cache${consulta}`, { method: 'DELETE' })).json();
      notify(resultado.mensagem);
    } catch (e) { notify(e.message); }
    setRemedir(vez => vez + 1);
  }
  const [entrada, setEntrada] = useState('');
  // As escolhas do pipeline costumam se repetir entre lives: ficam lembradas neste navegador, conferidas
  // na leitura (um valor fora do limite volta ao padrão). O vídeo escolhido não: muda a cada execução.
  const [maxCortes, setMaxCortes] = usePreferencia('clippro_pipeline_max_cortes', LIMITE_CORTES.padrao,
    so.inteiro(LIMITE_CORTES.minimo, LIMITE_CORTES.maximo));
  const [ignorarInicio, setIgnorarInicio] = usePreferencia('clippro_pipeline_ignorar_inicio', 0, so.numero(0));
  const [modoCuradoria, setModoCuradoria] = usePreferencia('clippro_pipeline_modo', 'hibrido', so.opcao(MODOS_CURADORIA));
  const [limiteAmostras, setLimiteAmostras] = usePreferencia('clippro_pipeline_amostras', LIMITE_AMOSTRAS.padrao,
    so.inteiro(LIMITE_AMOSTRAS.minimo, LIMITE_AMOSTRAS.maximo));
  const [termosJogo, setTermosJogo] = usePreferencia('clippro_pipeline_termos', '', so.texto(TAMANHO_TEXTO));
  const [idioma, setIdioma] = usePreferencia('clippro_idioma', 'pt', so.opcao(IDIOMAS_LIVE));
  const [foco, setFoco] = usePreferencia('clippro_foco', '', so.texto(TAMANHO_TEXTO));
  // Ordem da galeria e da Revisão de Legendas (geração ou nota da IA).
  const [ordenarPorNota, setOrdenarPorNota] = usePreferencia('clippro_ordenar_nota', false, so.booleano);
  const [detalhesClips, setDetalhesClips] = useState({});
  // Trechos marcados à mão: valem para o vídeo em que foram marcados (trocar o vídeo começa uma lista nova).
  const [trechosDe, setTrechosDe] = useState({ entrada: '', lista: [] });
  const [trechosAbertos, setTrechosAbertos] = useState(false);
  const manual = {
    trechos: trechosDe.entrada === entrada ? trechosDe.lista : [],
    setTrechos: mudar => setTrechosDe(atual => {
      const lista = atual.entrada === entrada ? atual.lista : [];
      return { entrada, lista: typeof mudar === 'function' ? mudar(lista) : mudar };
    }),
    aberto: trechosAbertos, setAberto: setTrechosAbertos,
  };
  const executandoRef = useRef(false);
  const [statusInfo, setStatusInfo] = useState({ 
    status: 'Awaiting', 
    progresso_pct: 0, 
    videos: [],
    tempo_decorrido: '00:00',
    tempo_total: '00:00'
  });
  const [carregando, setCarregando] = useState(false);
  const [modoInput, setModoInput] = usePreferencia('clippro_pipeline_origem', 'arquivo', so.opcao(ORIGENS));
  const [abaAtiva, setAbaAtiva] = useState('pipeline');
  // Modo Compacto: barra superior fina e barra lateral no lugar do cabeçalho e das abas. O conteúdo é o mesmo.
  const [compacto, setCompacto] = usePreferencia('clippro_compacto', false, so.booleano);
  // Espaço que Limpar cache liberaria; medido a cada troca de aba, só para mostrar no botão.
  const [descartavel, setDescartavel] = useState(0);
  const [remedir, setRemedir] = useState(0);
  // Seção do Como usar pedida por um botão "?"; o contador força rolar de novo ao repetir o clique.
  const [secaoGuia, setSecaoGuia] = useState(null);
  useEffect(() => {
    const abrir = (evento) => { setAbaAtiva('comoUsar'); setSecaoGuia({ id: evento.detail, vez: Date.now() }); };
    window.addEventListener('clippro:como-usar', abrir);
    return () => window.removeEventListener('clippro:como-usar', abrir);
  }, []);

  const [dialog, setDialog] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const exclusaoRef = useRef(false);
  const [selecionados, setSelecionados] = useState({});

  // 📂 Função para buscar os clipes físicos salvos na pasta (com sincronização instantânea em tempo real)
  const carregarClipsSalvos = async () => {
    try {
      const res = await apiFetch('/clips');
      const data = await res.json();
      
      const listaClips = data.clips || [];
      setDetalhesClips(Object.fromEntries(listaClips.map(c => [`/videos/${c.nome}`, c.curadoria])));
      const pathsClips = listaClips.map(c => {
        const nomeArquivo = typeof c === 'string' ? c : (c.nome || c.filename);
        if (nomeArquivo.startsWith('/videos/')) return nomeArquivo;
        return `/videos/${nomeArquivo.replace(/^\/+/, '')}`;
      });

      setStatusInfo(prev => ({
        ...prev,
        videos: pathsClips
      }));
    } catch (e) {
      console.error("Erro ao carregar clipes salvos da pasta:", e);
    }
  };

  // O tamanho no botão Limpar cache acompanha a aba e o vídeo aberto (cujo preview fica).
  useEffect(() => {
    const medicao = setTimeout(async () => {
      try {
        const dados = await (await apiFetch(`/revisao/cache${consultaCache(entrada)}`)).json();
        setDescartavel(dados.bytes_bases + dados.bytes_temporarios + dados.bytes_registros + (dados.bytes_antigos || 0) + (dados.bytes_navegador || 0));
      } catch { setDescartavel(0); }
    }, 400);
    return () => clearTimeout(medicao);
  }, [abaAtiva, entrada, remedir]);

  // Carrega os clipes salvos assim que a aplicação é montada
  useEffect(() => {
    const timer = setTimeout(carregarClipsSalvos, 0);
    return () => clearTimeout(timer);
  }, [abaAtiva]);

  // Recupera também execuções iniciadas antes de recarregar a página.
  useEffect(() => {
    let disposed = false;
    let timer;
    const consultar = async () => {
      try {
        const res = await apiFetch('/status');
        const data = await res.json();
        if (disposed) return;
        const terminou = executandoRef.current && !data.executando;
        executandoRef.current = Boolean(data.executando);
        setCarregando(Boolean(data.executando));
        setStatusInfo(prev => ({ ...data, videos: prev.videos }));
        if (terminou) await carregarClipsSalvos();
      } catch (e) {
        if (!disposed) setStatusInfo(prev => ({ ...prev, status: e.message, semComunicacao: true }));
      } finally {
        if (!disposed) timer = setTimeout(consultar, 1000);
      }
    };
    consultar();
    return () => { disposed = true; clearTimeout(timer); };
  }, [tAtual]);

  const iniciarGeracao = async () => {
    if (!entrada) {
      notify(t('app.semEntrada'));
      return;
    }
    // Modo manual: sem trecho, ou com algum por arrumar, abre a lista em vez de iniciar.
    const pedidoManual = modoCuradoria === 'manual' ? trechosDoPedido(manual.trechos) : null;
    if (pedidoManual?.erro) {
      notify(t(`pipeline.manual.${pedidoManual.erro}`));
      setTrechosAbertos(true);
      return;
    }
    setCarregando(true);
    try {
      await apiFetch('/iniciar-pipeline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entrada, max_cortes: Number(maxCortes), ignorar_inicio_segundos: Number(ignorarInicio),
          modo_curadoria: modoCuradoria, termos_jogo: termosJogo, limite_amostras: Number(limiteAmostras),
          idioma, foco,
          ...(pedidoManual && { trechos: pedidoManual.trechos }) })
      });
      executandoRef.current = true;
    } catch (e) {
      notify(t('app.erroIniciar', { erro: e.message }));
      setCarregando(false);
    }
  };

  const toggleCheckbox = (vidUrl) => {
    setSelecionados(prev => ({
      ...prev,
      [vidUrl]: !prev[vidUrl]
    }));
  };

  // Marca vários cortes de uma vez (Shift + clique na galeria), sem desmarcar os outros.
  const marcarVarios = (urls) => {
    setSelecionados(prev => ({ ...prev, ...Object.fromEntries(urls.map(url => [url, true])) }));
  };

  const selecionarTodos = () => {
    setSelecionados(Object.fromEntries(statusInfo.videos.map(url => [url, true])));
  };

  const limparSelecao = () => setSelecionados({});

  const exportarSelecionados = async () => {
    const listaParaExportar = Object.keys(selecionados).filter(k => selecionados[k] === true);
    if (listaParaExportar.length === 0) {
      notify(t('app.semSelecaoExportar'));
      return;
    }

    try {
      const res = await apiFetch('/exportar-selecionados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videos: listaParaExportar })
      });
      const data = await res.json();
      const mensagem = t('app.exportado', { mensagem: data.mensagem, pasta: data.pasta_destino });
      // Cada corte tem o próprio resultado: os que falharam aparecem com o motivo, sem esconder os que deram certo.
      if (data.falhas?.length) setDialog({ title: t('app.exportacaoPendencias'), message: mensagem, details: data.falhas });
      else notify(mensagem, t('app.exportacaoConcluida'));
    } catch (e) {
      notify(t('app.erroExportar', { erro: e.message }));
    }
  };

  // 🗑️ Exclui os cortes selecionados com proteção client-side para libertação de streams
  const deletarSelecionados = () => {
    const videos = statusInfo.videos.filter(url => selecionados[url]);
    setDialog(videos.length ? {
      title: t('app.excluirTitulo'),
      message: t('app.excluirPergunta', { total: videos.length }),
      confirm: true, videos,
    } : { title: t('app.nenhumSelecionado'), message: t('app.marqueParaExcluir') });
  };

  const confirmarExclusao = async () => {
    if (exclusaoRef.current || !dialog?.confirm) return;
    exclusaoRef.current = true;
    setExcluindo(true);
    const videos = dialog.videos;
    document.querySelectorAll('video[data-clip-url]').forEach(player => {
      if (!videos.includes(player.dataset.clipUrl)) return;
      player.pause();
      player.removeAttribute('src');
      player.querySelectorAll('source').forEach(source => source.removeAttribute('src'));
      player.load();
    });
    setStatusInfo(prev => ({ ...prev, videos: prev.videos.filter(url => !videos.includes(url)) }));
    try {
      await new Promise(resolve => setTimeout(resolve, 150));
      const res = await apiFetch('/deletar-selecionados', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videos }),
      });
      const data = await res.json();
      const removidos = new Set([...(data.arquivos || []), ...(data.ausentes || [])]);
      setSelecionados(prev => Object.fromEntries(Object.entries(prev).filter(([url]) => !removidos.has(url.split('/').pop()))));
      const problemas = [...(data.falhas || []), ...(data.avisos || [])];
      setDialog({ title: problemas.length ? t('app.exclusaoPendencias') : t('app.galeriaAtualizada'),
        message: data.mensagem, details: problemas });
    } catch (e) {
      setDialog({ title: t('app.erroExcluir'), message: e.message });
    } finally {
      await carregarClipsSalvos();
      setExcluindo(false);
      exclusaoRef.current = false;
    }
  };

  const conteudo = (
    /* Uma aba que quebra mostra o aviso só nela; trocar de aba (key) começa do zero. */
    <TelaDeErro key={abaAtiva} onde={abaAtiva}>
      {abaAtiva === 'pipeline' && (
        <PipelineTab
          abrirRevisao={() => setAbaAtiva('revisao')} semHardware={compacto}
          modoInput={modoInput} setModoInput={setModoInput}
          entrada={entrada} setEntrada={setEntrada}
          maxCortes={maxCortes} setMaxCortes={setMaxCortes}
          ignorarInicio={ignorarInicio} setIgnorarInicio={setIgnorarInicio}
          modoCuradoria={modoCuradoria} setModoCuradoria={setModoCuradoria}
          limiteAmostras={limiteAmostras} setLimiteAmostras={setLimiteAmostras} manual={manual}
          termosJogo={termosJogo} setTermosJogo={setTermosJogo} detalhesClips={detalhesClips}
          ordenarPorNota={ordenarPorNota} setOrdenarPorNota={setOrdenarPorNota}
          idioma={idioma} setIdioma={setIdioma} foco={foco} setFoco={setFoco}
          carregando={carregando} iniciarGeracao={iniciarGeracao}
          statusInfo={statusInfo} estadoOllama={estadoOllama}
          selecionados={selecionados} toggleCheckbox={toggleCheckbox} marcarVarios={marcarVarios}
          selecionarTodos={selecionarTodos} limparSelecao={limparSelecao}
          exportarSelecionados={exportarSelecionados}
          deletarSelecionados={deletarSelecionados}
        />
      )}
      {abaAtiva === 'passos' && <StepsTab compacto={compacto} statusInfo={statusInfo} estadoOllama={estadoOllama} />}
      {abaAtiva === 'social' && <SocialTab compacto={compacto} />}
      {abaAtiva === 'marca' && <BrandTab compacto={compacto} />}
      {abaAtiva === 'revisao' && <ReviewTab detalhesClips={detalhesClips} ordenarPorNota={ordenarPorNota} compacto={compacto} />}
      {abaAtiva === 'copyright' && <CopyrightTab compacto={compacto} />}
      {abaAtiva === 'comoUsar' && <GuideTab key={secaoGuia?.vez} secao={secaoGuia} compacto={compacto} />}
      {abaAtiva === 'novidades' && <NovidadesTab compacto={compacto} />}
    </TelaDeErro>
  );
  const dialogos = <GalleryDialog dialog={dialog} busy={excluindo} onClose={() => setDialog(null)} onConfirm={confirmarExclusao} />;

  if (compacto) {
    return (
      <div className="flex h-screen flex-col overflow-hidden bg-[#05070b] font-sans text-slate-100 selection:bg-[#9333ea] selection:text-white">
        <BarraSuperior estadoOllama={estadoOllama} compacto={compacto} setCompacto={setCompacto} abrirHardware={() => setAbaAtiva('passos')} />
        <div className="flex min-h-0 flex-1">
          <BarraLateral abaAtiva={abaAtiva} setAbaAtiva={setAbaAtiva} limparCache={limparCache} descartavel={descartavel} />
          <main className="flex min-w-0 flex-1 flex-col overflow-y-auto px-6 py-5">
            {/* Toda página abre com o mesmo título (TituloCompacto). O Pipeline não tem um
                próprio; as outras abas o desenham elas mesmas, com o Como Funciona de cada uma. */}
            {PAGINAS_SEM_TITULO.includes(abaAtiva) && (
              <TituloCompacto titulo={t(`compacto.paginas.${abaAtiva}.titulo`)} subtitulo={t(`compacto.paginas.${abaAtiva}.subtitulo`)} />
            )}
            <div className="flex flex-col gap-6">{conteudo}</div>
            <div className="mt-auto pt-6"><Footer /></div>
          </main>
        </div>
        {dialogos}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#05070b] text-slate-100 p-3 sm:p-5 font-sans selection:bg-[#9333ea] selection:text-white flex flex-col justify-between">
      <div>
        <Header estadoOllama={estadoOllama} />
        <div className="mb-4 flex items-center justify-between gap-3">
          <SeletorIdioma />
          {/* Chave na ponta direita, depois do sino: o mesmo lugar do Compacto. O aviso de Notificação
              abre para a esquerda do sino, sem cobri-la. */}
          <div className="flex items-center gap-3"><Notificacao /><ChaveCompacto compacto={compacto} setCompacto={setCompacto} /></div>
        </div>
        <div className="w-full mx-auto flex flex-col gap-6">
          <Tabs abaAtiva={abaAtiva} setAbaAtiva={setAbaAtiva} limparCache={limparCache} descartavel={descartavel} />
          <main className="flex flex-col gap-6">{conteudo}</main>
        </div>
      </div>
      {dialogos}
      <Footer />
    </div>
  );
}

export default App;
