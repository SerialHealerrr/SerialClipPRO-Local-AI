import React, { useEffect, useRef } from 'react';
import { apiFetch } from '../../api';
import { StudioCropper } from '../studio/StudioCropper';
import { useLargura, useTelaLarga } from '../studio/useEstudioHorizontal';
import { PainelConfiguracoes } from '../pipeline/PainelConfiguracoes';
import { PainelMonitoramento } from '../pipeline/PainelMonitoramento';
import { PainelHardware } from '../pipeline/PainelHardware';
import { GaleriaCortes } from '../pipeline/GaleriaCortes';

export function PipelineTab({
  abrirRevisao,
  modoInput, setModoInput,
  entrada, setEntrada,
  maxCortes, setMaxCortes, ignorarInicio, setIgnorarInicio,
  modoCuradoria, setModoCuradoria, termosJogo, setTermosJogo, detalhesClips = {}, ordenarPorNota, setOrdenarPorNota,
  idioma, setIdioma, foco, setFoco,
  limiteAmostras, setLimiteAmostras, manual,
  carregando, iniciarGeracao,
  statusInfo, estadoOllama,
  selecionados, toggleCheckbox, marcarVarios, exportarSelecionados,
  selecionarTodos, limparSelecao,
  deletarSelecionados,
  semHardware = false,
}) {
  // O Modo Estúdio salva o enquadramento pendente (e confere as referências) antes de gerar.
  const prepararEstudioRef = useRef(null);
  // Compacto em tela larga (xl): Estúdio na horizontal, com até metade da largura da grade.
  const gradeRef = useRef(null);
  const telaLarga = useTelaLarga();
  const estudioHorizontal = semHardware && telaLarga;
  const larguraGrade = useLargura(gradeRef, estudioHorizontal);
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

  return (
    <div className="flex flex-col gap-6">
      {/* No modo Compacto, Hardware & Pastas é página própria na barra lateral: aqui ficam 3 colunas. */}
      <div ref={gradeRef} className={`grid grid-cols-1 md:grid-cols-2 gap-3 items-start ${estudioHorizontal
        ? 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]'
        : semHardware ? 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)_minmax(0,1.6fr)]'
          : 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)_minmax(0,1fr)_minmax(0,1.2fr)]'}`}>
        
        {/* 1. CONFIGURAÇÕES */}
        <PainelConfiguracoes
          modoInput={modoInput} setModoInput={setModoInput} entrada={entrada} setEntrada={setEntrada}
          carregandoPreview={carregandoPreview}
          maxCortes={maxCortes} setMaxCortes={setMaxCortes} ignorarInicio={ignorarInicio} setIgnorarInicio={setIgnorarInicio}
          modoCuradoria={modoCuradoria} setModoCuradoria={setModoCuradoria} termosJogo={termosJogo} setTermosJogo={setTermosJogo}
          idioma={idioma} setIdioma={setIdioma} foco={foco} setFoco={setFoco}
          limiteAmostras={limiteAmostras} setLimiteAmostras={setLimiteAmostras} manual={manual}
          carregando={carregando} iniciar={iniciar} statusInfo={statusInfo} compacto={semHardware}
        />


        {/* 2. MONITORAMENTO EM TEMPO REAL */}
        <PainelMonitoramento statusInfo={statusInfo} carregando={carregando} compacto={semHardware} />

        {/* 3. HARDWARE & PASTAS */}
        {!semHardware && <PainelHardware statusInfo={statusInfo} estadoOllama={estadoOllama} abrirRevisao={abrirRevisao} />}

        <div className={`min-w-0 flex flex-col gap-3 ${estudioHorizontal ? 'self-stretch' : ''}`}>
        {/* 4. MODO ESTÚDIO COMPONENTIZADO (no Compacto, na horizontal: altura da linha, até metade da largura) */}
        <div className={`flex flex-col ${estudioHorizontal ? 'h-full' : ''}`}>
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

        </div>
        {/* GALERIA */}
        <GaleriaCortes
          statusInfo={statusInfo} detalhesClips={detalhesClips} ordenarPorNota={ordenarPorNota} setOrdenarPorNota={setOrdenarPorNota}
          selecionados={selecionados} toggleCheckbox={toggleCheckbox} marcarVarios={marcarVarios}
          exportarSelecionados={exportarSelecionados} selecionarTodos={selecionarTodos} limparSelecao={limparSelecao}
          deletarSelecionados={deletarSelecionados}
        />

      </div>
    </div>
  );
}
