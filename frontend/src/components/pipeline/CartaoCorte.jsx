import { MEDIA_BASE_URL } from '../../api';
import { clipIdentity } from '../../clipIdentity';
import { notaDoCorte } from '../../notaCorte';
import { CirculoNota } from '../layout/CirculoNota';
import { useDialog } from '../layout/useDialog';
import { useI18n } from '../../i18n/useI18n';
import { TextoPublicacao } from './TextoPublicacao';
import { NavIcon } from '../icons/Icons';

// Um corte da galeria: avaliação e nota da IA, o vídeo, a seleção e o botão Baixar.
export function CartaoCorte({ vidUrl, detalhesClips, selecionados, cliqueNoCorte, semSelecionarTexto, marcarCorte }) {
  const { notify } = useDialog();
  const { t } = useI18n();
  return (
    <div onClickCapture={event => cliqueNoCorte(event, vidUrl)} onMouseDown={semSelecionarTexto}
      className={`bg-[#0e0a1a] border p-3 rounded-xl flex flex-col gap-2.5 shadow-lg transition-all group ${selecionados[vidUrl] ? 'border-[#b3ff33] bg-[#12101e]' : 'border-[#1b1528] hover:border-[#9333ea]'}`}>
      {detalhesClips[vidUrl] && (() => {
        const nota = notaDoCorte(detalhesClips[vidUrl]);
        return <div className="flex items-start justify-between gap-2 text-xs text-slate-300">
          <div className="min-w-0">
            <strong>{['recomendado', 'revisar', 'sugestao'].includes(detalhesClips[vidUrl].avaliacao) ? t(`pipeline.avaliacao.${detalhesClips[vidUrl].avaliacao}`) : t('pipeline.avaliacao.curadoria')}</strong>
            <details className="mt-1"><summary className="cursor-pointer text-cyan-300">{t('pipeline.verAvaliacao')}</summary>
              {nota && <p className="mt-2 font-semibold text-slate-200">{t('pipeline.notasParciais', { interesse: nota.interesse, clareza: nota.clareza, desfecho: nota.desfecho })}</p>}
              <p className="mt-2 leading-relaxed">{detalhesClips[vidUrl].motivo}</p>
            </details>
          </div>
          <CirculoNota nota={nota} t={t} />
        </div>;
      })()}
      <div className="relative rounded-lg overflow-hidden bg-black aspect-[9/16] shadow-inner w-full border border-[#1f1633]">
        <video data-clip-url={vidUrl}
          controls 
          preload="metadata" 
          className="w-full h-full object-cover"
        >
          <source src={`${MEDIA_BASE_URL}${vidUrl}`} type="video/mp4" />
          {t('pipeline.semVideo')}
        </video>

        <div className="absolute top-2 left-2 z-10">
          <input 
            type="checkbox" 
            checked={!!selecionados[vidUrl]} 
            onChange={() => marcarCorte(vidUrl)}
            aria-label={t('pipeline.selecionarCorte', { corte: `${clipIdentity(vidUrl, t).titulo} · ${clipIdentity(vidUrl, t).sessao}` })}
            className="w-5 h-5 accent-[#b3ff33] cursor-pointer rounded shadow"
          />
        </div>

        <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded text-[10px] font-mono text-cyan-400 border border-white/10 pointer-events-none">
          {clipIdentity(vidUrl, t).numero !== null ? `#${clipIdentity(vidUrl, t).numero}` : t('corte.salvo')}
        </div>
      </div>

      <div className="flex justify-between items-center mt-0.5">
        <span title={vidUrl.split('/').pop()} className="text-xs font-mono font-bold text-slate-300 truncate max-w-[110px]">{clipIdentity(vidUrl, t).titulo}</span>
        <a 
          href={`${MEDIA_BASE_URL}${vidUrl}`} 
          onClick={async event => {
            if (!window.pywebview?.api?.salvar_corte) return;
            event.preventDefault();
            try {
              const result = await window.pywebview.api.salvar_corte(vidUrl.split('/').pop());
              if (!result.cancelado) notify(t('pipeline.videoSalvo', { caminho: result.caminho }), t('pipeline.downloadConcluido'));
            } catch (error) { notify(error.message, t('pipeline.erroSalvarVideo')); }
          }}
          download
          target="_blank"
          rel="noreferrer"
          className="text-[11px] bg-[#1b1528] hover:bg-[#9333ea] text-slate-200 hover:text-white px-2.5 py-1 rounded-md transition-all font-mono shadow"
        >
           {t('pipeline.baixar')}
        </a>
      </div>
      <p className="text-[10px] text-slate-400">{clipIdentity(vidUrl, t).sessao}</p>
      {/* Atalhos para a Revisão e a Edição, já com este corte aberto. */}
      <div className="grid grid-cols-2 gap-1.5">
        {[['revisao', 'revisarCurto', 'border-purple-400/50 bg-purple-800/70 hover:bg-purple-600'],
          ['edicao', 'editarCurto', 'border-cyan-400/50 bg-gradient-to-r from-cyan-800 to-blue-800 hover:brightness-125']].map(([pagina, rotulo, cor]) => (
          <button key={pagina} type="button" aria-label={t(`${pagina}.abrirDe`, { nome: vidUrl.split('/').pop() })}
            onClick={() => window.dispatchEvent(new CustomEvent('clippro:abrir-corte', { detail: { pagina, nome: vidUrl.split('/').pop() } }))}
            className={`flex items-center justify-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold text-slate-100 transition focus-visible:outline-2 focus-visible:outline-cyan-400 ${cor}`}>
            <NavIcon nome={pagina} className="h-3.5 w-3.5 shrink-0" />{t(`pipeline.${rotulo}`)}
          </button>
        ))}
      </div>
      <TextoPublicacao nome={vidUrl.split('/').pop()} rotulo={`${clipIdentity(vidUrl, t).titulo} · ${clipIdentity(vidUrl, t).sessao}`} />
    </div>
  );
}
