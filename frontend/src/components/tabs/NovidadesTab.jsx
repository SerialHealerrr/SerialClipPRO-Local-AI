import React, { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../../api';
import { useI18n } from '../../i18n/useI18n';
import { TituloCompacto } from '../layout/TituloCompacto';
import { NotasMarkdown } from '../layout/NotasMarkdown';

// Novidades: o histórico de versões da última versão publicada (o backend lê o CHANGELOG do
// GitHub e, sem rede, a cópia que veio no app).
// Ao lado, uma navegação que acompanha a rolagem, como a página de Releases do GitHub. Ela e a
// página mostram as mesmas versões: as 4 mais recentes e a instalada; as outras, num clique.
const RECENTES = 4;
const id = versao => `versao-${versao}`;

/** Versões à mostra e quantas ficaram de fora entre as recentes e a instalada. */
function versoesVisiveis(versoes, atual, todas) {
  if (todas) return { visiveis: versoes, entre: 0 };
  const indice = versoes.findIndex(v => v.versao === atual);
  const visiveis = versoes.slice(0, RECENTES);
  if (indice < RECENTES) return { visiveis, entre: 0 };
  return { visiveis: [...visiveis, versoes[indice]], entre: indice - RECENTES };
}

export function NovidadesTab() {
  const { t, idioma } = useI18n();
  const [dados, setDados] = useState(null);
  // O erro fica guardado com o idioma em que aconteceu: ao trocar de idioma, some sozinho
  // enquanto a nova consulta roda.
  const [falha, setFalha] = useState(null);
  const erro = falha?.idioma === idioma ? falha.mensagem : '';
  const [todas, setTodas] = useState(false);
  const [ativa, setAtiva] = useState(null);
  // Depois de um clique, a rolagem suave não troca o destaque: a última versão pode nem chegar ao topo.
  const cliqueAte = useRef(0);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const resposta = await apiFetch(`/novidades?idioma=${encodeURIComponent(idioma)}`);
        if (!resposta.ok) throw new Error(t('novidades.erro'));
        const json = await resposta.json();
        if (vivo) setDados(json);
      } catch (e) {
        if (vivo) setFalha({ idioma, mensagem: e.message || t('novidades.erro') });
      }
    })();
    return () => { vivo = false; };
  }, [idioma, t]);

  const versoes = dados?.versoes || [];
  const novas = versoes.filter(v => v.nova).length;
  const { visiveis, entre } = versoesVisiveis(versoes, dados?.atual, todas);
  const ocultas = versoes.length - visiveis.length;

  // Versão em destaque na navegação: a última cujo topo já passou da faixa de cima da tela; no fim
  // da página, a última de todas (ela pode não conseguir subir até lá). Escuta a rolagem de
  // qualquer elemento: no Compacto quem rola é o <main>, no layout normal, a janela.
  useEffect(() => {
    if (!visiveis.length) return undefined;
    const conferir = evento => {
      if (Date.now() < cliqueAte.current) return;
      const alvo = evento?.target instanceof Element ? evento.target : document.scrollingElement;
      // "Fim" só conta onde há rolagem de verdade: uma página curta não tem fim a alcançar.
      const rola = alvo && alvo.scrollHeight > alvo.clientHeight + 4;
      const noFim = rola && alvo.scrollHeight - alvo.scrollTop - alvo.clientHeight < 4;
      const faixa = window.innerHeight * 0.35;
      let atual = visiveis[0].versao;
      for (const { versao } of visiveis) {
        const el = document.getElementById(id(versao));
        if (el && el.getBoundingClientRect().top <= faixa) atual = versao;
      }
      setAtiva(noFim ? visiveis[visiveis.length - 1].versao : atual);
    };
    conferir();
    window.addEventListener('scroll', conferir, true);
    return () => window.removeEventListener('scroll', conferir, true);
  }, [visiveis.map(v => v.versao).join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const irPara = versao => {
    setAtiva(versao);
    cliqueAte.current = Date.now() + 1200;
    document.getElementById(id(versao))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const selo = (versao, nova) => (
    <>
      {nova && <span className="rounded-full bg-lime-300/15 px-2 py-0.5 text-[11px] font-semibold text-lime-200">{t('novidades.nova')}</span>}
      {versao === dados?.atual && <span className="rounded-full bg-cyan-400/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-200">{t('novidades.instalada')}</span>}
    </>
  );
  const marcadorEntre = (
    <button type="button" onClick={() => setTodas(true)}
      className="w-full rounded-lg px-3 py-1.5 text-left text-xs text-slate-500 hover:bg-[#0e0a1a] hover:text-slate-300">
      {t(entre === 1 ? 'novidades.entreUma' : 'novidades.entre', { quantas: entre })}
    </button>
  );

  const CARTAO = 'rounded-2xl border border-[#1b1528] bg-[#0a0712] shadow-xl';
  const botaoTodas = classe => ocultas > 0 && (
    <button type="button" onClick={() => setTodas(true)}
      className={`rounded-lg border border-cyan-400/40 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-cyan-950/40 focus-visible:outline-2 focus-visible:outline-cyan-400 ${classe}`}>
      {t('novidades.todas', { quantas: ocultas })}
    </button>
  );

  // Dois cards lado a lado: as notas, com as versões separadas por linhas (sem card dentro de
  // card), e a navegação à direita, que acompanha a rolagem.
  const subtitulo = dados ? t('novidades.subtitulo', { versao: dados.atual }) : t('novidades.carregando');
  // No Compacto o título é o padrão das páginas; no card ficam só os avisos (versões novas, sem rede).
  const avisos = novas > 0 || dados?.fonte === 'local';
  return (
    <>
    <TituloCompacto titulo={t('novidades.titulo')} subtitulo={subtitulo} />
    <div className="mx-auto flex w-full max-w-6xl items-start gap-5">
      <div className={`${CARTAO} flex min-w-0 flex-1 flex-col p-6`}>
        {avisos && <div className="border-b border-[#1b1528] pb-4">
          {novas > 0 && (
            <p className={`rounded-xl border border-lime-300/40 bg-lime-950/30 px-3 py-2 text-sm text-lime-100`}>
              {t(novas === 1 ? 'novidades.umaNova' : 'novidades.variasNovas', { quantas: novas, versao: dados.ultima })}
            </p>
          )}
          {dados?.fonte === 'local' && <p className="mt-2 text-xs text-slate-500">{t('novidades.semConexao')}</p>}
        </div>}

        {erro && <p role="alert" className="mt-4 rounded-xl border border-red-500/40 bg-red-950/30 px-3 py-2 text-sm text-red-200">{erro}</p>}

        {visiveis.map(({ versao, texto, nova }, n) => (
          <React.Fragment key={versao}>
            {entre > 0 && n === RECENTES && <div className="border-b border-dashed border-[#1b1528] py-2">{marcadorEntre}</div>}
            <section id={id(versao)} aria-labelledby={`${id(versao)}-titulo`}
              className="scroll-mt-4 border-b border-[#1b1528] py-5 text-sm text-slate-300 last:border-b-0 last:pb-0">
              <h3 id={`${id(versao)}-titulo`} className="mb-3 flex items-center gap-2.5 text-xl font-bold text-white">
                Serial ClipPRO {versao}{selo(versao, nova)}
              </h3>
              <NotasMarkdown texto={texto} idioma={idioma} />
            </section>
          </React.Fragment>
        ))}
        {botaoTodas('mt-5 self-center px-4 py-2')}
      </div>

      {visiveis.length > 0 && (
        <nav aria-label={t('novidades.navegacao')}
          className={`${CARTAO} sticky top-4 hidden max-h-[calc(100vh-8rem)] w-60 shrink-0 flex-col gap-0.5 overflow-y-auto p-3 md:flex`}>
          <p className="px-3 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-[.08em] text-slate-500">{t('novidades.navegacao')}</p>
          {visiveis.map(({ versao, nova }, n) => (
            <React.Fragment key={versao}>
              {entre > 0 && n === RECENTES && marcadorEntre}
              <button type="button" onClick={() => irPara(versao)} aria-current={ativa === versao ? 'true' : undefined}
                className={`flex w-full items-center gap-2 rounded-lg border-l-2 px-3 py-1.5 text-left text-[13px] transition-colors ${ativa === versao
                  ? 'border-[#9333ea] bg-[#9333ea]/15 font-bold text-white'
                  : 'border-transparent text-slate-300 hover:bg-[#0e0a1a] hover:text-white'}`}>
                <span className="whitespace-nowrap">Serial ClipPRO {versao}</span>
                {selo(versao, nova)}
              </button>
            </React.Fragment>
          ))}
          {botaoTodas('mt-2')}
        </nav>
      )}
    </div>
    </>
  );
}
