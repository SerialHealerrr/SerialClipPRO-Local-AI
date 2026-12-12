import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../api';
import { useI18n } from '../../i18n/useI18n';
import { TituloCompacto } from '../layout/TituloCompacto';
import { PainelHardware } from '../pipeline/PainelHardware';

// Os dois cartões do topo seguem o mesmo molde: título, ações e notas retráteis.
const CARTAO = 'bg-[#0e0a1a] border border-[#1f1633] p-5 rounded-xl text-sm flex flex-col gap-3';
const NOTAS = 'text-slate-400 border border-[#1f1633] rounded-lg p-3';

function ModelCard() {
  const { t, idioma } = useI18n();
  // Decimais com vírgula em português e ponto em inglês.
  const num = valor => (idioma === 'pt-BR' ? String(valor).replace('.', ',') : String(valor));
  const [info, setInfo] = useState(null);
  const [escolhido, setEscolhido] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [atualizando, setAtualizando] = useState(false);

  async function carregar() {
    setAtualizando(true);
    try {
      const dados = await (await apiFetch('/ia')).json();
      setInfo(dados);
      setEscolhido(dados.modelo_id);
    } catch (e) { setMensagem(e.message); }
    finally { setAtualizando(false); }
  }
  // Perfil e descrição dos modelos vêm do backend no idioma da interface: recarrega ao trocar.
  useEffect(() => { const timer = setTimeout(carregar, 0); return () => clearTimeout(timer); }, [idioma]);

  async function salvar() {
    setSalvando(true); setMensagem('');
    try {
      const dados = await (await apiFetch('/ia', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modelo: escolhido }),
      })).json();
      setInfo(dados);
      setEscolhido(dados.modelo_id);
      const salvo = dados.instalados.find(m => m.id === dados.modelo_id);
      setMensagem(t('passos.modeloSalvo', { nome: salvo?.nome || dados.modelo }));
    } catch (e) { setMensagem(e.message); }
    finally { setSalvando(false); }
  }

  const instalados = info?.instalados || [];
  const selecionado = instalados.find(m => m.id === escolhido);
  const atual = instalados.find(m => m.id === info?.modelo_id);
  const semMudanca = escolhido === info?.modelo_id;
  const botaoAtualizar = (
    <button onClick={carregar} disabled={atualizando} aria-label={t('passos.atualizarModelos')} title={t('passos.atualizarModelos')}
      className="h-9 w-9 flex items-center justify-center border border-slate-700 rounded-lg hover:border-purple-500 disabled:opacity-70">
      <svg viewBox="0 0 24 24" className={`w-4 h-4 ${atualizando ? 'animate-spin' : ''}`} fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12a9 9 0 0 1-15.4 6.4L3 16" /><path d="M3 21v-5h5" />
        <path d="M3 12a9 9 0 0 1 15.4-6.4L21 8" /><path d="M21 3v5h-5" />
      </svg>
    </button>
  );
  const chip = 'rounded-full border px-2 py-0.5 text-[10px] font-semibold';
  // Lista aberta, uma linha por modelo instalado (como um gerenciador de modelos): clique para
  // escolher e confirme em Selecionar. O que cada um é fica na dica e nas Notas.
  return (
    <div className={CARTAO}>
      <div className="flex items-center gap-2">
        <h3 className="mr-auto text-base font-bold text-slate-200">{t('passos.modeloTitulo')}</h3>
        <button disabled={!info || salvando || semMudanca} onClick={salvar}
          className="h-9 rounded-lg bg-purple-700 px-4 font-semibold hover:bg-purple-600 disabled:opacity-50 disabled:hover:bg-purple-700">
          {salvando ? t('passos.salvando') : !info || semMudanca ? t('passos.selecionado') : t('passos.selecionar')}
        </button>
        {botaoAtualizar}
      </div>
      {/* Quem nunca usou o Ollama costuma achar que precisa entrar numa conta (como no Claude ou no
          ChatGPT) ou deixar a janela dele aberta. Nada disso: ele só precisa estar rodando. */}
      <p className="flex items-start gap-2 rounded-lg border border-cyan-400/30 bg-cyan-950/20 px-3 py-2 text-slate-300">
        <span aria-hidden="true" className="font-bold text-cyan-300">i</span>
        <span>{t('passos.ollamaSemConta')}</span>
      </p>
      {info && !info.ollama_online && <p className="text-amber-400">{t('passos.ollamaOffline')}</p>}
      {info && info.ollama_online && !info.modelo_instalado && (
        <p className="text-amber-400">{t('passos.modeloAusente', { modelo: info.modelo })}</p>
      )}
      {(!info || instalados.length > 0) && (
        <div role="radiogroup" aria-label={t('passos.modeloTitulo')}
          className="overflow-hidden rounded-lg border border-[#1f1633] divide-y divide-[#1f1633]">
          {!info && <p className="px-3 py-2.5 text-slate-400">{t('passos.consultandoOllama')}</p>}
          {/* Modelo configurado que saiu do Ollama: continua na lista, marcado, com o aviso. */}
          {info && !atual && (
            <button type="button" role="radio" aria-checked={escolhido === info.modelo_id} onClick={() => setEscolhido(info.modelo_id)}
              className={`flex w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left ${escolhido === info.modelo_id ? 'border-l-[#9333ea] bg-[#9333ea]/15' : 'border-l-transparent hover:bg-[#151024]'}`}>
              <span aria-hidden="true" className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${escolhido === info.modelo_id ? 'border-[#b3ff33]' : 'border-slate-600'}`}>
                {escolhido === info.modelo_id && <span className="h-2 w-2 rounded-full bg-[#b3ff33]" />}
              </span>
              <span className="font-semibold text-slate-100">{info.modelo_id}</span>
              <span className={`${chip} border-amber-500/40 bg-amber-950/30 text-amber-200`}>{t('passos.naoInstalado')}</span>
            </button>
          )}
          {instalados.map(m => {
            const marcado = m.id === escolhido;
            const memoria = m.memoria_gb ? t('passos.gbVideo', { gb: num(m.memoria_gb) }) : t('passos.gbDisco', { gb: num(m.tamanho_gb) });
            return (
              <button key={m.id} type="button" role="radio" aria-checked={marcado} title={m.descricao}
                onClick={() => setEscolhido(m.id)}
                className={`flex w-full items-center gap-3 border-l-2 px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cyan-400 ${marcado
                  ? 'border-l-[#9333ea] bg-[#9333ea]/15'
                  : 'border-l-transparent hover:bg-[#151024]'}`}>
                <span aria-hidden="true" className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${marcado ? 'border-[#b3ff33]' : 'border-slate-600'}`}>
                  {marcado && <span className="h-2 w-2 rounded-full bg-[#b3ff33]" />}
                </span>
                <span className="font-semibold text-slate-100">{m.nome}</span>
                {m.perfil && <span className={`${chip} border-purple-500/40 bg-purple-950/40 text-purple-200`}>{m.perfil}</span>}
                {m.id === info?.modelo_id && <span className={`${chip} border-cyan-400/40 bg-cyan-950/40 text-cyan-200`}>{t('passos.emUsoCurto')}</span>}
                {m.cabe_na_gpu === false && <span className={`${chip} border-amber-500/40 bg-amber-950/30 text-amber-200`}>{t('passos.naoCabe')}</span>}
                <span className="ml-auto shrink-0 font-mono text-[11px] text-slate-400">{memoria}</span>
              </button>
            );
          })}
        </div>
      )}
      {selecionado?.cabe_na_gpu === false && (
        <p className="text-amber-400">
          {t('passos.memoriaInsuficiente', { gb: num(info.memoria_gpu_gb) })}
        </p>
      )}
      <p role="status" className="text-slate-300 empty:hidden">{mensagem}</p>
      <details className={NOTAS}>
        <summary className="cursor-pointer font-medium text-slate-300">{t('passos.notas')}</summary>
        {selecionado && <p className="mt-2 text-slate-300">{selecionado.descricao}</p>}
        <p className="mt-2">
          {t('passos.emUso')} <span className="text-slate-200">{atual?.nome || info?.modelo || '—'}</span>
          {info?.memoria_gpu_gb ? ` · ${t('passos.suaPlaca', { gb: num(info.memoria_gpu_gb) })}` : ''}.
          {' '}{t('passos.instalarOutro')} <code>ollama pull {t('passos.nomeModelo')}</code> {t('passos.instalarOutroFim')}
        </p>
      </details>
    </div>
  );
}

export function StepsTab({ statusInfo = {}, estadoOllama = null }) {
  const { t } = useI18n();
  const [environment, setEnvironment] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  async function check() {
    setChecking(true); setError('');
    try { setEnvironment(await (await apiFetch('/ambiente')).json()); }
    catch (e) { setError(e.message); }
    finally { setChecking(false); }
  }
  // As peças da página; o Compacto e o layout normal só mudam a arrumação.
  const dependencias = (
    <div className={CARTAO}>
      <h3 className="text-base font-bold text-slate-200">{t('passos.dependencias')}</h3>
      <button disabled={checking} onClick={check} className="self-start h-10 bg-purple-700 rounded px-4">{checking ? t('passos.verificando') : t('passos.verificar')}</button>
      <p role="status" className="empty:hidden">{error}</p>
      {environment && <div className="mt-3">
        {Object.entries(environment.dependencias).map(([name, status]) => <p key={name}>{name}: {status}</p>)}
        <p className="mt-2 break-all">{t('passos.seusArquivos', { pasta: environment.pasta_dados })}</p>
        <p>{environment.observacao}</p>
      </div>}
      <details className={NOTAS}>
        <summary className="cursor-pointer font-medium text-slate-300">{t('passos.notas')}</summary>
        <p className="mt-2">{t('passos.notasInstalador')}</p>
      </details>
    </div>
  );
  const checklist = (
    <div className="bg-[#0e0a1a]/70 border border-[#1f1633] p-4 rounded-xl">
      <div className="flex items-center gap-2 text-slate-200 font-bold text-base mb-3">
        <span className="text-[#00ffff]">✅</span> {t('passos.checklist')}
      </div>
      <ul className="space-y-2 text-sm text-slate-400 list-disc list-inside">
        {['ffmpeg', 'ollama', 'modelo', 'entrada', 'preview'].map(item => <li key={item}>{t(`passos.itensChecklist.${item}`)}</li>)}
      </ul>
    </div>
  );
  const dicas = (
    <div className="bg-[#0e0a1a]/70 border border-[#1f1633] p-4 rounded-xl">
      <div className="flex items-center gap-2 text-slate-200 font-bold text-base mb-3">
        <span className="text-[#b3ff33]">💡</span> {t('passos.dicas')}
      </div>
      <ul className="space-y-2 text-sm text-slate-400 list-disc list-inside">
        {['hibrido', 'contexto', 'parar'].map(item => <li key={item}>{t(`passos.itensDicas.${item}`)}</li>)}
      </ul>
    </div>
  );
  // O uso do app é explicado no Como Usar; aqui fica só a preparação.
  const proximo = (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 rounded-xl border border-cyan-400/40 bg-gradient-to-r from-purple-950/40 to-cyan-950/30 p-4 text-center">
      <p className="text-sm font-semibold text-slate-200">{t('passos.proximoTitulo')}</p>
      <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('clippro:como-usar', { detail: 'curadoria' }))}
        className="rounded-xl border border-cyan-400/60 bg-cyan-950/50 px-4 py-2 text-sm font-bold text-cyan-200 hover:bg-cyan-900/60">
        {t('passos.proximoBotao')} →
      </button>
    </div>
  );

  // À esquerda, o modelo de IA com o Hardware & Pastas ao lado
  // e, embaixo, o convite para o Como Usar; numa coluna estreita à direita, checklist, dicas e
  // dependências, um sobre o outro.
  return (
    <>
      <TituloCompacto titulo={t('passos.titulo')} subtitulo={t('passos.subtitulo')} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid grid-cols-1 items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_360px]">
            <ModelCard />
            <PainelHardware statusInfo={statusInfo} estadoOllama={estadoOllama} />
          </div>
          {proximo}
        </div>
        <div className="flex flex-col gap-4">{checklist}{dicas}{dependencias}</div>
      </div>
    </>
  );
}
