import React from 'react';
import { ModoIcon, SetaIcon } from '../icons/Icons';
import { useI18n } from '../../i18n/useI18n';
import { MODOS_CURADORIA } from '../../opcoesPipeline';
import { CORES_MODO, estiloModo } from './coresModo';

// Posição de cada modo em relação ao ativo: 0 no meio, -1 e 1 dos lados, 2 escondido atrás.
const POSICOES = {
  0: { left: '50%', transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1 },
  [-1]: { left: '17%', transform: 'translate(-50%,-50%) scale(.85)', opacity: .7 },
  1: { left: '83%', transform: 'translate(-50%,-50%) scale(.85)', opacity: .7 },
  2: { left: '50%', transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 },
};

/** Seleção dos cortes no painel completo: um carrossel que dá a volta, com o modo ativo grande no meio.
 *  A explicação do modo fica dentro do card (dicas do modo), para não repetir aqui. */
export function CarrosselModos({ modoCuradoria, setModoCuradoria, carregando }) {
  const { t } = useI18n();
  const trilho = React.useRef(null);
  const total = MODOS_CURADORIA.length;
  const atual = Math.max(0, MODOS_CURADORIA.indexOf(modoCuradoria));
  const posicao = i => { let d = (i - atual + total) % total; if (d > total / 2) d -= total; return d; };
  const ir = passo => setModoCuradoria(MODOS_CURADORIA[(atual + passo + total) % total]);

  // Setas do teclado no grupo, como num grupo de opções: o foco acompanha o modo ativo.
  function teclar(evento) {
    const passo = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[evento.key];
    if (!passo || carregando) return;
    evento.preventDefault();
    ir(passo);
    requestAnimationFrame(() => trilho.current?.querySelector('[aria-checked="true"]')?.focus());
  }

  const seta = (direcao, passo, rotulo) => (
    <button type="button" onClick={() => ir(passo)} disabled={carregando} aria-label={rotulo} title={rotulo}
      className="h-8 w-6 shrink-0 rounded-md transition hover:brightness-125 hover:drop-shadow-[0_0_6px_var(--brilho)] active:scale-90 focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-40">
      <SetaIcon direcao={direcao} />
    </button>
  );

  return (
    <div style={estiloModo(modoCuradoria)} className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        {seta('esquerda', -1, t('pipeline.modoAnterior'))}
        <div ref={trilho} role="radiogroup" aria-label={t('pipeline.selecaoCortes')} onKeyDown={teclar}
          className="relative h-[52px] min-w-0 flex-1">
          {MODOS_CURADORIA.map((modo, i) => {
            const p = posicao(i);
            const ativo = p === 0;
            const { cor, brilho } = CORES_MODO[modo];
            return <button key={modo} type="button" role="radio" aria-checked={ativo} tabIndex={ativo ? 0 : -1}
              disabled={carregando} onClick={() => setModoCuradoria(modo)}
              style={{ ...POSICOES[p], ...(ativo ? { color: cor, filter: `drop-shadow(0 0 10px ${brilho})` } : {}) }}
              className={`absolute top-1/2 flex flex-col items-center gap-0.5 rounded-lg px-1 transition-all duration-300 ease-out focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:cursor-not-allowed ${
                ativo ? 'z-10' : p === 2 ? 'pointer-events-none' : 'text-slate-300 hover:opacity-100!'}`}>
              <ModoIcon modo={modo} metallic={!ativo} className="h-6 w-6" />
              <span className="whitespace-nowrap text-[11px] font-bold">{t(`pipeline.modosCurtos.${modo}`)}</span>
            </button>;
          })}
        </div>
        {seta('direita', 1, t('pipeline.modoSeguinte'))}
      </div>
      <div aria-hidden="true" className="flex justify-center gap-1.5">
        {MODOS_CURADORIA.map((modo, i) => <i key={modo}
          className={`h-1.5 rounded-full transition-all duration-300 ${i === atual ? 'w-4 bg-[var(--cor)]' : 'w-1.5 bg-[#2a2340]'}`} />)}
      </div>
    </div>
  );
}
