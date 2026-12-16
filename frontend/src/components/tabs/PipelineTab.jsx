import React, { useEffect, useRef } from 'react';
import { apiFetch } from '../../api';
import { useEstimativa } from '../../estimativa';
import { StudioCropper } from '../studio/StudioCropper';
import { useLargura, useTelaLarga } from '../studio/useEstudioHorizontal';
import { PainelConfiguracoes } from '../pipeline/PainelConfiguracoes';
import { PainelMonitoramento } from '../pipeline/PainelMonitoramento';
import { GaleriaCortes } from '../pipeline/GaleriaCortes';
import { MeusTrechos } from '../pipeline/MeusTrechos';
import { CarrosselModos } from '../pipeline/CarrosselModos';
import { PipelineEmEtapas, ResumoEtapas } from '../pipeline/PipelineEmEtapas';
import { useI18n } from '../../i18n/useI18n';
import { usePreferencia, so } from '../../preferencias';
import { problemaDoTrecho } from '../../opcoesPipeline';


export function PipelineTab({
  modoInput, setModoInput,
  entrada, setEntrada,
  maxCortes, setMaxCortes, ignorarInicio, setIgnorarInicio,
  modoCuradoria, setModoCuradoria, termosJogo, setTermosJogo, detalhesClips = {}, ordenarPorNota, setOrdenarPorNota,
  idioma, setIdioma, foco, setFoco,
  limiteAmostras, setLimiteAmostras, manual,
  carregando, iniciarGeracao,
  statusInfo,
  selecionados, toggleCheckbox, marcarVarios, exportarSelecionados,
  selecionarTodos, limparSelecao,
  deletarSelecionados,
}) {
  const { t } = useI18n();
  const estimativa = useEstimativa({ entrada, modoCuradoria, maxCortes, ignorarInicio, trechos: manual?.trechos,
    executando: carregando || Boolean(statusInfo?.executando) });
  // As etapas são um recurso a mais, nunca imposto: o app abre no painel completo, quem quiser abre as
  // etapas pelo botão, e a escolha fica lembrada.
  const [visao, setVisao] = usePreferencia('clippro_pipeline_visao', 'completo', so.opcao(['etapas', 'completo']));
  const [etapa, setEtapa] = React.useState(entrada.trim() ? 'formato' : 'origem');
  const etapasRef = useRef(null);
  const larguraEtapas = useLargura(etapasRef, visao === 'etapas');
  // O Modo Estúdio salva o enquadramento pendente (e confere as referências) antes de gerar.
  const prepararEstudioRef = useRef(null);
  // Tela larga (xl): Estúdio na horizontal, com até metade da largura da grade.
  const gradeRef = useRef(null);
  const telaLarga = useTelaLarga();
  const estudioHorizontal = telaLarga;
  const larguraGrade = useLargura(gradeRef, estudioHorizontal);
  // O Estúdio tem a altura do card do Pipeline fechado. Com uma seção aberta, só o Pipeline cresce, e a
  // Galeria passa para o lado dele.
  const [alturaEstudio, setAlturaEstudio] = React.useState(0);
  const [pipelineExpandido, setPipelineExpandido] = React.useState(false);
  const galeriaAoLado = estudioHorizontal && visao === 'completo' && pipelineExpandido;
  const iniciar = async () => {
    if (prepararEstudioRef.current && !await prepararEstudioRef.current()) return;
    iniciarGeracao();
  };
  const [carregandoPreview, setCarregandoPreview] = React.useState(false);
  const [previewPronto, setPreviewPronto] = React.useState(0);
  // O pedido do preview falhou (app sem resposta, entrada recusada): o estúdio avisa na hora, sem esperar.
  const [erroPreview, setErroPreview] = React.useState('');

  // 🚀 Disparador automático do Preview com sincronização de estado e cache-buster
  useEffect(() => {
    if (!entrada.trim()) return;

    const timer = setTimeout(async () => {
      try {
        setCarregandoPreview(true);
        setPreviewPronto(0);
        setErroPreview('');
        await apiFetch('/gerar-preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entrada })
        });
        setPreviewPronto(Date.now());
      } catch (err) {
        setErroPreview(err.message);
      } finally {
        setCarregandoPreview(false);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [entrada, modoInput]);

  const propsConfiguracoes = {
    modoInput, setModoInput, entrada, setEntrada, carregandoPreview,
    maxCortes, setMaxCortes, ignorarInicio, setIgnorarInicio,
    modoCuradoria, setModoCuradoria, termosJogo, setTermosJogo,
    idioma, setIdioma, foco, setFoco, limiteAmostras, setLimiteAmostras, manual,
    carregando, iniciar, statusInfo,
  };
  const galeria = (
    <GaleriaCortes
      statusInfo={statusInfo} detalhesClips={detalhesClips} ordenarPorNota={ordenarPorNota} setOrdenarPorNota={setOrdenarPorNota}
      selecionados={selecionados} toggleCheckbox={toggleCheckbox} marcarVarios={marcarVarios}
      exportarSelecionados={exportarSelecionados} selecionarTodos={selecionarTodos} limparSelecao={limparSelecao}
      deletarSelecionados={deletarSelecionados} aoLado={galeriaAoLado}
    />
  );

  if (visao === 'etapas') {
    const marcaManual = modoCuradoria === 'manual' && Boolean(manual);
    const trechosCertos = marcaManual ? manual.trechos.filter(trecho => !problemaDoTrecho(trecho)).length : 0;
    const bloqueio = {
      origem: entrada.trim() ? null : t('pipeline.etapas.origem.falta'),
      formato: null,
      analise: marcaManual && !trechosCertos ? t('pipeline.manual.semTrechos') : null,
      momentos: null,
    };
    const resumo = [
      { etapa: 'origem', rotulo: t('pipeline.etapas.momentos.video'), valor: entrada.split(/[\\/]/).pop() || entrada },
      { etapa: 'analise', rotulo: t('pipeline.selecaoCortes'), valor: t(`pipeline.modosCurtos.${modoCuradoria}`) },
      { etapa: 'analise', rotulo: t(marcaManual ? 'pipeline.etapas.momentos.trechos' : 'pipeline.etapas.momentos.cortes'),
        valor: marcaManual ? String(trechosCertos) : t('pipeline.ateCortes', { total: maxCortes }) },
      { etapa: 'analise', rotulo: t('pipeline.idiomaLive'), valor: t(`pipeline.idiomasLive.${idioma}`) },
    ];
    const paineis = {
      origem: <div className="mx-auto w-full max-w-3xl"><PainelConfiguracoes {...propsConfiguracoes} parte="origem" /></div>,
      formato: <div ref={etapasRef} className="flex min-w-0 flex-col gap-3">
        <p className="text-sm text-slate-400">{t('pipeline.etapas.formato.dica')}</p>
        {/* Na horizontal, o Estúdio ocupa a altura que recebe (como na linha do painel completo): aqui, a da
            janela menos o topo, entre 470 e 680 px, para os botões Voltar e Próximo ficarem à vista. */}
        <div className={telaLarga ? 'h-[clamp(470px,calc(100vh-330px),680px)]' : ''}>
          <StudioCropper
            source={entrada} previewPronto={previewPronto} buscandoPreview={carregandoPreview} erroPreview={erroPreview}
            prepararRef={prepararEstudioRef} horizontal={telaLarga} larguraMaxima={larguraEtapas || 800}
          />
        </div>
      </div>,
      analise: <div className={`grid items-start gap-4 ${marcaManual ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]' : 'mx-auto w-full max-w-3xl'}`}>
        <PainelConfiguracoes {...propsConfiguracoes} parte="analise" />
        {marcaManual && <MeusTrechos embutido visivel={etapa === 'analise'} entrada={entrada} modoInput={modoInput}
          trechos={manual.trechos} setTrechos={manual.setTrechos} carregando={carregando}
          juntar={manual.juntar} setJuntar={manual.setJuntar} videos={manual.videos} setVideos={manual.setVideos} />}
      </div>,
      momentos: <>
        <div className="grid items-start gap-4 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-4">
            <ResumoEtapas itens={resumo} setEtapa={setEtapa} />
            <PainelConfiguracoes {...propsConfiguracoes} parte="acoes" />
          </div>
          <PainelMonitoramento statusInfo={statusInfo} carregando={carregando} estimativa={estimativa} />
        </div>
        {galeria}
      </>,
    };
    return <PipelineEmEtapas etapa={etapa} setEtapa={setEtapa} bloqueio={bloqueio} paineis={paineis}
      painelCompleto={() => setVisao('completo')} />;
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Três colunas: Configurações, Monitoramento e Estúdio (o Hardware & Pastas fica em Primeiros Passos). */}
      <div ref={gradeRef} className={`grid grid-cols-1 md:grid-cols-2 gap-3 items-start ${galeriaAoLado ? 'grid-rows-[auto_auto_1fr]' : ''} ${estudioHorizontal
        ? 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]'
        : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)_minmax(0,1.6fr)]'}`}>

        {/* Primeira linha: o carrossel de modos sobre a coluna das Configurações e, do outro lado, o Ver em
            etapas. Ela desce as três colunas por igual, sem esticar o card nem o Modo Estúdio. */}
        <CarrosselModos modoCuradoria={modoCuradoria} setModoCuradoria={setModoCuradoria} carregando={carregando} />
        {/* Quem prefere ir passo a passo volta às etapas por aqui. */}
        <button type="button" onClick={() => setVisao('etapas')} title={t('pipeline.etapas.dicaVerEtapas')}
          className="max-md:order-first justify-self-end self-start md:col-start-2 xl:col-start-3 rounded-full border border-cyan-400/70 bg-cyan-950/30 px-3 py-1 text-xs font-bold text-cyan-200 hover:bg-cyan-900/50 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400">
          {t('pipeline.etapas.verEtapas')}
        </button>

        {/* 1. CONFIGURAÇÕES */}
        <PainelConfiguracoes {...propsConfiguracoes} onAlturaFechada={setAlturaEstudio} onExpandido={setPipelineExpandido} />

        {/* 2. MONITORAMENTO EM TEMPO REAL */}
        <PainelMonitoramento statusInfo={statusInfo} carregando={carregando} estimativa={estimativa} />

        {/* 3. MODO ESTÚDIO COMPONENTIZADO (em tela larga, na horizontal: até metade da largura e a altura do
            card do Pipeline fechado; abrir uma seção de outro card não muda a dele) */}
        <div data-card="estudio" className="min-w-0 flex flex-col" style={estudioHorizontal && alturaEstudio ? { height: alturaEstudio } : undefined}>
          <StudioCropper
            source={entrada}
            previewPronto={previewPronto}
            buscandoPreview={carregandoPreview}
            erroPreview={erroPreview}
            prepararRef={prepararEstudioRef}
            horizontal={estudioHorizontal}
            larguraMaxima={larguraGrade ? larguraGrade / 2 : 800}
          />
        </div>
        {/* GALERIA */}
        {galeria}

      </div>
    </div>
  );
}
