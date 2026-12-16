import { useRef } from 'react';
import { apiFetch } from '../../api';
import { ordenarPelaNota } from '../../notaCorte';
import { useDialog } from '../layout/useDialog';
import { useI18n } from '../../i18n/useI18n';
import { CartaoCorte } from './CartaoCorte';

// Galeria dos cortes prontos: ordenação pela nota, seleção (com Ctrl e Shift), exportar, excluir e abrir a pasta.
export function GaleriaCortes({
  statusInfo, detalhesClips, ordenarPorNota, setOrdenarPorNota,
  selecionados, toggleCheckbox, marcarVarios, exportarSelecionados,
  selecionarTodos, limparSelecao, deletarSelecionados, aoLado = false,
}) {
  const { notify } = useDialog();
  const { t } = useI18n();
  const quantidadeSelecionada = statusInfo.videos.filter(url => selecionados[url]).length;
  // Galeria na ordem da geração ou pela nota da IA; a Revisão de Legendas segue a mesma escolha.
  const videosExibidos = ordenarPorNota ? ordenarPelaNota(statusInfo.videos, url => detalhesClips[url]) : statusInfo.videos;

  // Seleção na galeria como no Windows: Ctrl + clique marca ou desmarca um corte; Shift + clique marca
  // todos entre o último corte clicado e este. Sem tecla, o clique segue para o vídeo e os botões.
  // Janelas abertas de dentro do cartão (Texto para publicar) ficam de fora: lá, Shift + clique seleciona texto.
  const naJanela = event => Boolean(event.target?.closest?.('dialog'));
  const ancoraSelecao = useRef(null);
  const marcarCorte = (vidUrl) => {
    ancoraSelecao.current = vidUrl;
    toggleCheckbox(vidUrl);
  };
  const cliqueNoCorte = (event, vidUrl) => {
    if ((!event.ctrlKey && !event.metaKey && !event.shiftKey) || naJanela(event)) return;
    event.preventDefault();
    event.stopPropagation();
    const lista = videosExibidos;
    // O intervalo só parte do último clicado se ele ainda estiver marcado: depois de "Limpar seleção"
    // (ou de desmarcá-lo), o Shift + clique marca só o corte clicado e o torna a nova referência.
    const inicio = selecionados[ancoraSelecao.current] ? lista.indexOf(ancoraSelecao.current) : -1;
    if (event.shiftKey && inicio >= 0) {
      const fim = lista.indexOf(vidUrl);
      marcarVarios(lista.slice(Math.min(inicio, fim), Math.max(inicio, fim) + 1));
      ancoraSelecao.current = vidUrl;
    } else {
      marcarCorte(vidUrl);
    }
  };
  // Shift + clique selecionaria o texto da página entre os cliques.
  const semSelecionarTexto = (event) => { if (event.shiftKey && !naJanela(event)) event.preventDefault(); };

  const abrirPastaExportados = async () => {
    try {
      const resposta = await apiFetch('/abrir-pasta-exportados', { method: 'POST' });
      if (!resposta.ok) throw new Error((await resposta.json().catch(() => ({}))).detail || resposta.statusText);
    } catch (erro) {
      notify(t('pipeline.erroAbrirPasta', { erro: erro.message }));
    }
  };

  return (
    // Com o card do Pipeline expandido, a Galeria abre espaço: fica ao lado dele, sob as outras duas colunas.
    <div data-card="galeria" className={`min-w-0 ${aoLado ? 'col-start-2 col-end-4 row-start-3 self-stretch' : 'md:col-span-full mx-1 sm:mx-3'} bg-[#0a0712] border border-[#1b1528] p-4 sm:p-5 rounded-2xl shadow-xl flex flex-col gap-4`}>
      {/* Dois blocos que quebram inteiros: título e ajuda à esquerda, seleção e ações à direita.
          Assim a arrumação é a mesma em qualquer idioma, mesmo com textos de tamanhos diferentes. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-[#1b1528] pb-3">
        <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-200 flex items-center gap-2">
          <span></span> {t('pipeline.galeria')}
        </h2>
          <button type="button" aria-pressed={ordenarPorNota} onClick={() => setOrdenarPorNota(v => !v)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${ordenarPorNota
              ? 'border-lime-400/70 bg-lime-950/40 text-lime-300' : 'border-slate-600 text-slate-300 hover:border-slate-400 hover:text-white'}`}>
            {t('pipeline.ordenarPorNota')}
          </button>
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('clippro:como-usar', { detail: 'avaliacao' }))}
            className="rounded-full border border-cyan-400/50 px-2.5 py-0.5 text-[11px] font-bold text-cyan-300 hover:bg-cyan-950/40">
            ? {t('estudio.comoFuncionaPodcast')}
          </button>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
          {/* A dica do Ctrl/Shift aparece ao passar o mouse e é lida junto pelos leitores de tela. */}
          <span className="cursor-help text-xs font-mono text-slate-400 underline decoration-dotted decoration-slate-600 underline-offset-4"
            title={t('pipeline.dicaSelecao')} aria-live="polite">
            <span>{t('pipeline.selecionados', { selecionados: quantidadeSelecionada, total: statusInfo.videos.length })}</span>
            <span className="sr-only"> {t('pipeline.dicaSelecao')}</span>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={selecionarTodos}
              disabled={statusInfo.videos.length === 0 || quantidadeSelecionada === statusInfo.videos.length}
              className="bg-[#1b1528] hover:bg-[#9333ea] text-white px-3 py-2 rounded-xl text-xs font-mono transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {t('pipeline.selecionarTodos')}
            </button>
            <button
              type="button"
              onClick={limparSelecao}
              disabled={quantidadeSelecionada === 0}
              className="bg-[#1b1528] hover:bg-[#9333ea] text-white px-3 py-2 rounded-xl text-xs font-mono transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {t('pipeline.limparSelecao')}
            </button>
            <button 
              onClick={deletarSelecionados}
              className="bg-gradient-to-r from-red-600 to-rose-600 hover:opacity-90 text-white font-black px-3 py-2 rounded-xl text-xs font-mono tracking-wide shadow transition-all flex items-center gap-1.5 cursor-pointer"
            >
               {t('pipeline.excluirSelecionados')}
            </button>
            {/* Um botão dividido: exportar e, na parte mais escura, abrir a pasta de exportação. */}
            <div className="flex items-stretch rounded-xl overflow-hidden shadow">
              <button
                type="button"
                onClick={exportarSelecionados}
                className="bg-gradient-to-r from-emerald-500 to-cyan-500 hover:brightness-110 text-slate-950 font-black px-3 py-2 text-xs font-mono tracking-wide transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {t('pipeline.exportarSelecionados')}
              </button>
              <button
                type="button"
                onClick={abrirPastaExportados}
                title={t('pipeline.abrirPastaDica')}
                className="bg-gradient-to-r from-cyan-600 to-cyan-700 hover:brightness-110 border-l border-slate-950/40 text-slate-950 font-black px-3 py-2 text-xs font-mono tracking-wide transition-all cursor-pointer"
              >
                {t('pipeline.abrirPasta')}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="clip-gallery-grid">
        {videosExibidos.map(vidUrl => (
          <CartaoCorte key={vidUrl} vidUrl={vidUrl} detalhesClips={detalhesClips} selecionados={selecionados}
            cliqueNoCorte={cliqueNoCorte} semSelecionarTexto={semSelecionarTexto} marcarCorte={marcarCorte} />
        ))}
        {statusInfo.videos.length === 0 && (
          <div className="text-center py-16 border border-dashed border-[#1b1528] rounded-xl col-span-full bg-[#0e0a1a]/50">
            <span className="text-4xl block mb-2 opacity-50"></span>
            <p className="text-xs text-slate-400 font-mono">{t('pipeline.galeriaVazia')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
