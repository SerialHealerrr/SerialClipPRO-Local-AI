import React, { useState } from 'react';
import { useI18n } from '../../i18n/useI18n';
import { NavIcon } from '../icons/Icons';
import { tamanho } from '../../tamanho';
import { usePreferencia, so } from '../../preferencias';
import { useDoacoes, useRelatar } from './useCabecalho';

// Barra lateral. Lugares fixos: trabalho em cima, ajuda no meio, manutenção embaixo.
// Recolhida, mostra só os ícones e eles navegam direto; o botão do topo abre e recolhe (sem hover).
const TRABALHO = ['pipeline', 'revisao', 'edicao', 'marca', 'social', 'copyright'];
const AJUDA = ['passos', 'comoUsar', 'novidades'];

export function BarraLateral({ abaAtiva, setAbaAtiva, limparCache, descartavel = 0, disco = null }) {
  const { t } = useI18n();
  // Aberta no padrão: quem chega pela primeira vez vê o nome de cada lugar.
  const [aberta, setAberta] = usePreferencia('clippro_barra_aberta', true, so.booleano);
  const [doacoesAbertas, setDoacoesAbertas] = useState(false);
  const doacoes = useDoacoes();
  const relatar = useRelatar();

  const item = (id, rotulo, icone = id, extra = null, props = {}) => {
    const ativa = abaAtiva === id;
    return (
      <button key={id} type="button" title={aberta ? undefined : rotulo} aria-label={aberta ? undefined : rotulo}
        aria-current={ativa ? 'page' : undefined} onClick={() => setAbaAtiva(id)} {...props}
        className={`relative flex w-full items-center gap-2.5 rounded-lg px-[9px] py-[7px] text-left text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 ${ativa
          ? 'bg-gradient-to-r from-[#9333ea]/25 to-[#00ffff]/[.07] text-white shadow-[inset_2px_0_0_#9333ea]'
          : 'text-slate-400 hover:bg-[#0e0a1a] hover:text-slate-200'}`}>
        {/* Novidades: o ícone em verde-limão com um brilho leve, para se diferenciar sem chamar demais. */}
        {id === 'novidades'
          ? <span className="[filter:drop-shadow(0_0_4px_rgba(179,255,51,0.55))]"><NavIcon nome={icone} metallic={false} className="h-[18px] w-[18px] shrink-0 text-[#b3ff33]" /></span>
          : <span className={ativa ? '' : 'opacity-85'}><NavIcon nome={icone} /></span>}
        <Rotulo aberta={aberta}>{rotulo}</Rotulo>
        {extra}
      </button>
    );
  };
  const grupo = chave => aberta
    ? <p className="px-2.5 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-[.08em] text-slate-500">{t(chave)}</p>
    : <hr className="mx-1.5 my-2 border-[#1b1528]" />;
  // Abaixo de 100 MB o tamanho não chama atenção (mesma regra do botão das abas).
  const cache = descartavel >= 100 * 1024 ** 2 &&
    <span className={`ml-auto text-[11px] text-cyan-300 ${aberta ? '' : 'hidden'}`}>{tamanho(descartavel)}</span>;

  return (
    <nav aria-label={t('compacto.navegacao')}
      className={`flex shrink-0 flex-col gap-0.5 overflow-y-auto overflow-x-hidden whitespace-nowrap border-r border-[#1b1528] bg-[#0a0712] px-2.5 py-3 transition-[width] duration-[260ms] ease-[cubic-bezier(.2,.8,.2,1)] ${aberta ? 'w-[212px]' : 'w-14'}`}>
      <button type="button" onClick={() => setAberta(valor => !valor)} aria-expanded={aberta}
        title={t(aberta ? 'compacto.recolher' : 'compacto.abrir')} aria-label={t(aberta ? 'compacto.recolher' : 'compacto.abrir')}
        className="mb-1 flex w-full items-center gap-2.5 rounded-lg px-[9px] py-[7px] text-xs text-slate-500 hover:bg-[#0e0a1a] hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-cyan-400">
        <span className={`transition-transform ${aberta ? '-scale-x-100' : ''}`}><NavIcon nome="barra" /></span>
        <Rotulo aberta={aberta}>{t('compacto.recolher')}</Rotulo>
      </button>

      {grupo('compacto.trabalho')}
      {TRABALHO.map(id => item(id, t(`compacto.itens.${id}`)))}
      {grupo('compacto.ajuda')}
      {AJUDA.map(id => item(id, t(`abas.${id}`)))}

      <div className="mt-auto flex flex-col gap-0.5 border-t border-[#1b1528] pt-2">
        {/* Relatar um problema: abre o formulário de bug do GitHub. */}
        {item('relatar', t('relatar.botao'), 'relatar', null, { onClick: relatar, 'aria-current': undefined })}
        {/* Apoiar: borda no degradê da marca, como os botões de doação do cabeçalho normal. */}
        <button type="button" aria-expanded={doacoesAbertas} title={aberta ? undefined : t('compacto.apoiar')}
          aria-label={aberta ? undefined : t('compacto.apoiar')}
          onClick={() => { if (!aberta) setAberta(true); setDoacoesAbertas(valor => !aberta || !valor); }}
          className="mb-1 flex w-full items-center gap-2.5 rounded-lg border border-transparent px-2 py-1.5 text-left text-[13px] text-slate-100 [background:linear-gradient(#0a0712,#0a0712)_padding-box,linear-gradient(90deg,#b3ff33,#9333ea,#00ffff)_border-box] focus-visible:outline-2 focus-visible:outline-cyan-400">
          <NavIcon nome="apoiar" metallic={false} className="h-[18px] w-[18px] shrink-0 text-pink-500" />
          <Rotulo aberta={aberta}>{t('compacto.apoiar')}</Rotulo>
        </button>
        {aberta && doacoesAbertas && (
          <div className="flex flex-wrap gap-1.5 pb-2 pl-8">
            {doacoes.map(({ id, url, onClick }) => (
              <a key={id} href={url} target="_blank" rel="noopener noreferrer" onClick={onClick}
                className="rounded-lg border border-[#1b1528] bg-[#0e0a1a] px-2 py-1 text-[11px] font-bold text-slate-100 hover:border-purple-500/60">
                {t(`compacto.doacao.${id}`)}
              </a>
            ))}
          </div>
        )}
        {item('limparCache', t('abas.limparCache'), 'limparCache', cache, { onClick: limparCache, 'aria-current': undefined })}
        <EspacoLivre disco={disco} aberta={aberta} />
      </div>
    </nav>
  );
}

// Espaço livre no disco dos dados do app, no fim da barra: âmbar abaixo de 10 GB, vermelho abaixo do
// mínimo para iniciar uma geração (2 GB). Recolhida, fica só a barrinha, com tudo na dica.
function EspacoLivre({ disco, aberta }) {
  const { t } = useI18n();
  if (!disco?.total) return null;
  const nivel = disco.livre < disco.minimo ? 'critico' : disco.livre < disco.atencao ? 'pouco' : 'ok';
  const cor = { ok: 'text-slate-300', pouco: 'text-amber-300', critico: 'text-red-400' }[nivel];
  const barra = { ok: 'bg-gradient-to-r from-[#9333ea] to-[#00ffff]', pouco: 'bg-amber-400', critico: 'bg-red-500' }[nivel];
  const usado = Math.min(100, Math.max(2, 100 - (disco.livre / disco.total) * 100));
  const rotulo = t('compacto.disco.rotulo', { unidade: disco.unidade }).trim();
  const livres = t('compacto.disco.livres', { tamanho: tamanho(disco.livre) });
  const aviso = nivel === 'ok' ? '' : t(`compacto.disco.${nivel}`, { minimo: tamanho(disco.minimo) });
  const dica = [t('compacto.disco.dica', { unidade: disco.unidade || '—' }), aviso].filter(Boolean).join(' ');
  return (
    <div title={dica} aria-label={[`${rotulo} · ${livres}`, aviso].filter(Boolean).join('. ')} role="group"
      className="mt-3 flex flex-col gap-1.5 border-t border-[#1b1528] px-[9px] pt-3">
      {aberta && (
        <div className="flex items-center gap-2 text-[11px]">
          <NavIcon nome="disco" className="h-3.5 w-3.5 shrink-0" />
          <span className="text-slate-500">{rotulo}</span>
          <span className={`ml-auto font-semibold ${cor}`}>{livres}</span>
        </div>
      )}
      <div aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-[#1b1528]">
        <div className={`h-full rounded-full ${barra}`} style={{ width: `${usado}%` }} />
      </div>
      {aberta && aviso && <p className={`whitespace-normal text-[10.5px] leading-snug ${cor}`}>{aviso}</p>}
    </div>
  );
}

// Some na hora ao recolher; ao abrir, surge deslizando um pouco depois da barra começar a crescer.
function Rotulo({ aberta, children }) {
  return (
    <span className={`inline-block transition-[opacity,transform] ${aberta
      ? 'translate-x-0 opacity-100 delay-75 duration-200'
      : 'pointer-events-none -translate-x-1.5 opacity-0 duration-75'}`}>
      {children}
    </span>
  );
}
