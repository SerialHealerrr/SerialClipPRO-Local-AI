import React, { useState } from 'react';
import { version } from '../../../../version.json';
import { useI18n } from '../../i18n/useI18n';
import { AtualizacaoDialog } from './AtualizacaoDialog';
import { Notificacao } from './Notificacao';
import { SeletorIdioma } from './SeletorIdioma';
import { useNovaVersao } from './useCabecalho';

// Barra superior: identidade, versão e atualização à esquerda; estado da IA, idioma e notificações
// à direita. O estado do app fica num lugar só.
export function BarraSuperior({ estadoOllama = null, abrirHardware }) {
  const { t } = useI18n();
  const [atualizacaoAberta, setAtualizacaoAberta] = useState(false);
  const novaVersao = useNovaVersao();
  const indisponivel = estadoOllama === 'fechado' || estadoOllama === 'modeloAusente';
  const modeloAusente = estadoOllama === 'modeloAusente';
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b border-[#1b1528] bg-[#0a0712] px-4">
      <div className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-tr from-[#b3ff33] via-[#9333ea] to-[#00ffff] p-[2px]">
        <img src="https://static-cdn.jtvnw.net/jtv_user_pictures/96fca220-b708-41a9-aef9-79acd713e459-profile_image-70x70.png"
          alt="SerialHealer Logo" className="h-full w-full rounded-full bg-black object-cover" />
      </div>
      <span className="bg-gradient-to-r from-[#b3ff33] via-[#9333ea] to-[#00ffff] bg-clip-text text-base font-black tracking-wide text-transparent">
        Serial ClipPRO
      </span>
      <span className="rounded-full border border-purple-500/40 bg-purple-950/40 px-2 py-0.5 font-mono text-xs text-cyan-300">
        {t('cabecalho.versao', { versao: version })}
      </span>
      {/* Cinza e discreto por padrão; aceso (lima, com ponto pulsando) quando há versão nova. */}
      <button type="button" onClick={() => setAtualizacaoAberta(true)}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-cyan-300 ${novaVersao
          ? 'border-lime-400/70 bg-lime-950/40 text-lime-300 shadow-[0_0_12px_rgba(179,255,51,0.35)] hover:bg-lime-900/40'
          : 'border-slate-600 text-slate-300 hover:border-slate-400 hover:text-white'}`}>
        {novaVersao && <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-lime-300" />}
        {novaVersao ? t('cabecalho.atualizacaoDisponivel', { versao: novaVersao }) : t('cabecalho.verificarAtualizacoes')}
      </button>

      <div className="flex-1" />

      {/* O estado da IA leva aos Primeiros Passos: modelo, hardware e dependências. */}
      <button type="button" onClick={abrirHardware} title={t('compacto.verHardware')}
        className={`flex items-center gap-2 rounded-full border border-transparent px-2.5 py-1 font-mono text-xs transition-colors hover:border-[#1b1528] hover:bg-[#0e0a1a] focus-visible:outline-2 focus-visible:outline-cyan-400 ${modeloAusente ? 'text-amber-300' : indisponivel ? 'text-red-300' : 'text-slate-300'}`}>
        <span className={`h-2 w-2 rounded-full ${estadoOllama === 'ativo' ? 'animate-pulse bg-[#b3ff33]' : modeloAusente ? 'bg-amber-400' : indisponivel ? 'bg-red-500' : 'bg-slate-500'}`} />
        <span role="status">{t(estadoOllama === 'ativo' ? 'cabecalho.motorAtivo' : indisponivel ? 'cabecalho.motorIndisponivel' : 'cabecalho.motorVerificando')}</span>
      </button>
      <SeletorIdioma />
      <Notificacao />
      <AtualizacaoDialog aberto={atualizacaoAberta} onFechar={() => setAtualizacaoAberta(false)} />
    </header>
  );
}
