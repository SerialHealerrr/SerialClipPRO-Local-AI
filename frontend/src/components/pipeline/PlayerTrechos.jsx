import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { apiFetch, MEDIA_BASE_URL } from '../../api';
import { useI18n } from '../../i18n/useI18n';
import { DURACAO_TRECHO, formatarTempo, lerTempo, problemaDoTrecho } from '../../opcoesPipeline';

const botao = 'rounded-lg border px-3 py-1.5 text-xs font-bold focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-40';

/** Player do vídeo do computador no Eu marco os trechos: o original inteiro, com a linha do tempo dos
 *  trechos embaixo. Pause no ponto e use Início aqui / Fim aqui no trecho selecionado, ou clique na barra
 *  para pular. Um formato que o player não abre (HEVC e 10 bits de celular, AVI) oferece uma cópia leve só
 *  para assistir, feita pelo app; os tempos digitados continuam valendo enquanto isso. */
/** ``trechos`` traz null no lugar dos trechos de outro vídeo (Juntar): a barra pula, e os números seguem
 *  os da lista. ``abrirEm`` é o ponto onde o vídeo abre (o trecho clicado em Ver). */
export function PlayerTrechos({ entrada, trechos, ativo, setAtivo, marcar, novoTrecho, abrirEm = null, ref }) {
  const { t } = useI18n();
  const video = useRef(null);
  const barra = useRef(null);
  const [url, setUrl] = useState(null);
  const [erro, setErro] = useState(null);
  // O player não abre este formato; ``copia`` acompanha a cópia leve pedida pela pessoa.
  const [semFormato, setSemFormato] = useState(false);
  const [copia, setCopia] = useState(null);
  const chave = url?.split('/').pop();
  const [duracao, setDuracao] = useState(0);
  const [agora, setAgora] = useState(0);

  useEffect(() => {
    // Outro vídeo remonta o player (key={entrada} no MeusTrechos): o estado começa do zero.
    let vivo = true;
    apiFetch('/video-local', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caminho: entrada }) })
      .then(resposta => resposta.json())
      .then(dados => { if (vivo) setUrl(MEDIA_BASE_URL + dados.url); })
      .catch(falha => { if (vivo) setErro(falha.message); });
    return () => { vivo = false; };
  }, [entrada]);

  // Cópia em andamento: confere a cada segundo; pronta, o player passa a tocar a cópia.
  useEffect(() => {
    if (copia?.estado !== 'gerando' || !chave) return undefined;
    const relogio = setInterval(() => {
      apiFetch(`/video-local/${chave}/copia`).then(resposta => resposta.json()).then(situacao => {
        setCopia(situacao);
        if (situacao.estado === 'pronta') { setSemFormato(false); setUrl(MEDIA_BASE_URL + situacao.url); }
      }).catch(falha => setCopia({ estado: 'falhou', erro: falha.message }));
    }, 1000);
    return () => clearInterval(relogio);
  }, [copia?.estado, chave]);

  const prepararCopia = () => {
    setCopia({ estado: 'gerando', progresso: 0 });
    apiFetch(`/video-local/${chave}/copia`, { method: 'POST' }).then(resposta => resposta.json()).then(situacao => {
      setCopia(situacao);
      if (situacao.estado === 'pronta') { setSemFormato(false); setUrl(MEDIA_BASE_URL + situacao.url); }
    }).catch(falha => setCopia({ estado: 'falhou', erro: falha.message }));
  };

  const irPara = (segundos) => {
    if (!video.current) return;
    video.current.currentTime = Math.max(0, Math.min(segundos, duracao || segundos));
    setAgora(video.current.currentTime);
  };
  useImperativeHandle(ref, () => ({ irPara }));

  // Clique (ou arraste) na barra: pula para aquele ponto do vídeo.
  const pularPelaBarra = (evento) => {
    if (!duracao || !barra.current) return;
    const caixa = barra.current.getBoundingClientRect();
    irPara((evento.clientX - caixa.left) / caixa.width * duracao);
  };
  const temAtivo = ativo !== null && Boolean(trechos[ativo]);
  const fimNovo = Math.min(agora + 30, duracao || agora + 30);

  if (erro) return <p role="alert" className="mt-4 rounded-lg border border-amber-500/50 bg-amber-950/20 p-3 text-sm text-amber-200">{erro}</p>;
  if (semFormato) return <div role="alert" className="mt-4 flex flex-col items-start gap-2 rounded-lg border border-amber-500/50 bg-amber-950/20 p-3 text-sm text-amber-200">
    <p>{t('pipeline.manual.player.formato')}</p>
    {copia?.estado === 'gerando'
      ? <>
        <p className="font-bold text-cyan-200" aria-live="polite">{t('pipeline.manual.player.preparandoCopia', { progresso: copia.progresso ?? 0 })}</p>
        <div className="h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-purple-950" aria-hidden="true">
          <div className="h-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-[width]" style={{ width: `${copia.progresso ?? 0}%` }} />
        </div>
        <p className="text-xs text-slate-400">{t('pipeline.manual.player.copiaDica')}</p>
      </>
      : <button type="button" onClick={prepararCopia} disabled={!chave}
        className={`${botao} border-cyan-400/60 bg-cyan-950 text-cyan-100 hover:bg-cyan-900`}>{t('pipeline.manual.player.prepararCopia')}</button>}
    {copia?.estado === 'falhou' && <p className="text-amber-100">{copia.erro}</p>}
  </div>;
  return <div className="mt-4 flex flex-col gap-2 rounded-xl border border-purple-700/60 bg-[#090612] p-3">
    {!url && <p className="py-6 text-center text-sm text-slate-400">{t('pipeline.manual.player.carregando')}</p>}
    {url && <video key={url} ref={video} src={url} controls preload="metadata" aria-label={t('pipeline.manual.player.video')}
      onLoadedMetadata={e => {
        // Vídeo num codec que o player não decodifica, com som que ele toca: abre só o áudio, sem imagem.
        if (!e.currentTarget.videoWidth) { setSemFormato(true); return; }
        setDuracao(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0);
        if (abrirEm) e.currentTarget.currentTime = abrirEm;
      }}
      onTimeUpdate={e => setAgora(e.currentTarget.currentTime)} onSeeked={e => setAgora(e.currentTarget.currentTime)}
      onError={() => setSemFormato(true)}
      className="max-h-[40vh] w-full rounded-lg bg-black" />}
    {duracao > 0 && <>
      {/* Linha do tempo: cada trecho é um bloco numerado; o selecionado fica em ciano. */}
      <div ref={barra} data-testid="linha-do-tempo" title={t('pipeline.manual.player.dicaBarra')}
        onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); pularPelaBarra(e); }}
        onPointerMove={e => { if (e.buttons === 1) pularPelaBarra(e); }}
        className="relative h-9 cursor-pointer touch-none overflow-hidden rounded-lg border border-purple-800/70 bg-[#151024]">
        {trechos.map((trecho, i) => {
          if (!trecho) return null;
          const inicio = lerTempo(trecho.inicio);
          const fim = lerTempo(trecho.fim);
          if (inicio === null || fim === null || fim <= inicio || inicio >= duracao) return null;
          const cor = i === ativo ? 'border-cyan-200 bg-cyan-400/70 text-[#05070b]'
            : problemaDoTrecho(trecho) ? 'border-amber-300 bg-amber-500/50 text-amber-50' : 'border-purple-300/70 bg-purple-500/55 text-white';
          return <button key={i} type="button" aria-label={t('pipeline.manual.trecho', { numero: i + 1 })} aria-pressed={i === ativo}
            onPointerDown={e => e.stopPropagation()} onClick={() => { setAtivo(i); irPara(inicio); }}
            style={{ left: `${inicio / duracao * 100}%`, width: `max(1.25rem, ${(Math.min(fim, duracao) - inicio) / duracao * 100}%)` }}
            className={`absolute inset-y-1 flex items-center justify-center overflow-hidden rounded border text-[10px] font-bold ${cor}`}>{i + 1}</button>;
        })}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 bg-lime-300 shadow-[0_0_6px_#bef264]" style={{ left: `${agora / duracao * 100}%` }} />
      </div>
      <div aria-hidden="true" className="flex justify-between font-mono text-[10px] text-slate-500">
        {[0, .25, .5, .75, 1].map(parte => <span key={parte}>{formatarTempo(Math.round(duracao * parte))}</span>)}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm text-lime-300" aria-live="off">{formatarTempo(agora)}</span>
        <button type="button" disabled={!temAtivo} onClick={() => marcar(ativo, 'inicio', agora)}
          className={`${botao} border-cyan-400/60 bg-cyan-950 text-cyan-100 hover:bg-cyan-900`}>[ {t('pipeline.manual.player.inicioAqui')}</button>
        <button type="button" disabled={!temAtivo} onClick={() => marcar(ativo, 'fim', agora)}
          className={`${botao} border-cyan-400/60 bg-cyan-950 text-cyan-100 hover:bg-cyan-900`}>{t('pipeline.manual.player.fimAqui')} ]</button>
        <button type="button" disabled={!novoTrecho || duracao - agora < DURACAO_TRECHO.minimo} onClick={() => novoTrecho(agora, fimNovo)}
          className={`${botao} border-lime-400/60 bg-lime-950/60 text-lime-100 hover:bg-lime-900/60`}>+ {t('pipeline.manual.player.novoAqui')}</button>
        <span className="text-xs text-slate-400">{temAtivo
          ? t('pipeline.manual.player.selecionado', { numero: ativo + 1 })
          : t('pipeline.manual.player.nenhumSelecionado')}</span>
      </div>
    </>}
  </div>;
}
