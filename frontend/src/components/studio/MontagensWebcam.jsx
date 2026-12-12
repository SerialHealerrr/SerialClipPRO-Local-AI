import React from 'react';

import { useI18n } from '../../i18n/useI18n';
import { RecorteMidia } from './RecorteMidia';

// Espaço da webcam no corte: 608 de 1920 px de altura (mesma conta de core/composition.py).
export const FRACAO_WEBCAM = 608 / 1920;

// Webcam no espaço 16:9: fora do 16:9 ela entra inteira e as sobras recebem a mesma webcam desfocada.
export function WebcamNoEspaco({ box, preenche, proporcao, mediaUrl, videoRefs = [], onMediaError, espelho = false }) {
  const [frente, fundo] = videoRefs;
  if (preenche) return <RecorteMidia box={box} mediaUrl={mediaUrl} videoRef={frente} onError={onMediaError} espelho={espelho} />;
  const largo = proporcao > 16 / 9;
  return (
    <>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden blur-sm brightness-90"
        style={{ aspectRatio: proporcao, ...(largo ? { height: '100%' } : { width: '100%' }) }}>
        <RecorteMidia box={box} mediaUrl={mediaUrl} videoRef={fundo} onError={onMediaError} espelho={espelho} />
      </div>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-hidden"
        style={{ aspectRatio: proporcao, ...(largo ? { width: '100%' } : { height: '100%' }) }}>
        <RecorteMidia box={box} mediaUrl={mediaUrl} videoRef={frente} onError={onMediaError} espelho={espelho} />
      </div>
    </>
  );
}

// Webcam + Conteúdo e React: as duas montagens do corte vertical, como na prévia do Podcast.
// 1) webcam em cima e conteúdo embaixo (no React, o conteúdo segue o rosto da cena);
// 2) as cenas sem a webcam: close no rosto (câmera em tela cheia) ou só o conteúdo.
// A montagem da cena atual fica acesa e marcada "Este plano".
export function MontagensWebcam({
  mostrarMidia, mediaUrl, onMediaError, videoRefs, webcamBox, webcamPreenche, proporcaoWebcam,
  conteudoBox, semWebcamBox, perfilSemWebcam, planoAtual, larguraCelular,
}) {
  const { t } = useI18n();
  const [webcamFrente, webcamFundo, conteudo, semWebcam] = videoRefs;
  const cenaComWebcam = !planoAtual || planoAtual.perfil === 'webcam';
  const celulares = [
    { chave: 'webcam', rotulo: t('estudio.montagemWebcam'), ativa: cenaComWebcam },
    { chave: 'semWebcam', rotulo: t(perfilSemWebcam === 'close' ? 'estudio.montagemClose' : 'estudio.montagemSoConteudo'),
      ativa: !cenaComWebcam },
  ];
  return (
    <div className="flex items-start gap-2">
      {celulares.map(({ chave, rotulo, ativa }) => (
        <div key={chave} className={`flex flex-col items-center gap-1 transition-opacity ${ativa ? '' : 'opacity-40'}`}>
          <span className="text-[10px] font-mono text-slate-300 font-bold uppercase tracking-wider whitespace-nowrap">{rotulo}</span>
          <div className={`relative ${larguraCelular ? '' : 'w-24 '}overflow-hidden rounded-[10px] bg-black outline outline-1 ${ativa ? 'outline-white/70' : 'outline-[#221838]'}`}
            style={{ aspectRatio: 9 / 16, ...(larguraCelular ? { width: larguraCelular } : {}) }}>
            {chave === 'webcam' ? (
              <>
                <div className="absolute inset-x-0 top-0 overflow-hidden ring-1 ring-inset ring-pink-400/70" style={{ height: `${FRACAO_WEBCAM * 100}%` }}>
                  {mostrarMidia && <WebcamNoEspaco box={webcamBox} preenche={webcamPreenche} proporcao={proporcaoWebcam}
                    mediaUrl={mediaUrl} videoRefs={[webcamFrente, webcamFundo]} onMediaError={onMediaError} />}
                </div>
                <div className="absolute inset-x-0 bottom-0 overflow-hidden ring-1 ring-inset ring-cyan-300/70" style={{ height: `${(1 - FRACAO_WEBCAM) * 100}%` }}>
                  {mostrarMidia && <RecorteMidia box={conteudoBox} mediaUrl={mediaUrl} videoRef={conteudo} onError={onMediaError} />}
                </div>
              </>
            ) : (
              <div className="absolute inset-0 overflow-hidden ring-1 ring-inset ring-fuchsia-400/70">
                {mostrarMidia && <RecorteMidia box={semWebcamBox} mediaUrl={mediaUrl} videoRef={semWebcam} onError={onMediaError} />}
              </div>
            )}
            {/* Fora do Podcast a legenda sai embaixo, nas duas montagens. */}
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold text-yellow-300">{t('estudio.legendaAqui')}</span>
          </div>
          {ativa && planoAtual && (
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white">{t('estudio.estePlano')}</span>
          )}
        </div>
      ))}
    </div>
  );
}
