import { useEffect, useId, useRef, useState } from 'react';
import { apiFetch } from '../../api';
import { copiarTexto } from '../../copiarTexto';
import { lerPreferencia } from '../../preferencias';
import { useI18n } from '../../i18n/useI18n';
import { LIMITE_DESCRICAO, LIMITE_TITULO, listaDeHashtags, textoCompleto, textoDeHashtags } from '../../textoPublicacao';

const VAZIO = { titulo: '', descricao: '', hashtags: '' };
const campo = 'w-full rounded-lg border border-[#2a2140] bg-[#090612] px-3 py-2 text-sm text-white outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30';

/**
 * Texto da publicação de um corte da Galeria: título, descrição e hashtags para colar no YouTube,
 * TikTok e Instagram. A IA sugere só quando a pessoa pede (lendo a fala do corte); tudo é editável,
 * fica salvo com o corte ao sair de cada campo e cada parte tem o próprio Copiar.
 */
export function TextoPublicacao({ nome, rotulo }) {
  const { t } = useI18n();
  const janela = useRef(null);
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState(VAZIO);
  const salvo = useRef(VAZIO);
  const [anterior, setAnterior] = useState(null);
  const [estado, setEstado] = useState('pronto');
  const [aviso, setAviso] = useState('');
  const [copiado, setCopiado] = useState('');
  const id = useId();

  useEffect(() => {
    const dialogo = janela.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);

  const doServidor = dados => ({ titulo: dados.titulo || '', descricao: dados.descricao || '', hashtags: textoDeHashtags(dados.hashtags || []) });

  const abrir = async () => {
    setAberto(true);
    setAviso(''); setAnterior(null); setCopiado(''); setEstado('carregando');
    try {
      const dados = doServidor(await (await apiFetch(`/publicacao?nome=${encodeURIComponent(nome)}`)).json());
      salvo.current = dados;
      setTexto(dados);
    } catch (erro) { setAviso(erro.message); }
    setEstado('pronto');
  };

  const salvar = async (novo = texto) => {
    if (['titulo', 'descricao', 'hashtags'].every(chave => novo[chave] === salvo.current[chave])) return;
    try {
      const resposta = await apiFetch('/publicacao/salvar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, titulo: novo.titulo, descricao: novo.descricao, hashtags: listaDeHashtags(novo.hashtags) }),
      });
      salvo.current = novo;
      // As hashtags voltam limpas (sem símbolos nem repetidas): o campo mostra o que ficou salvo.
      const limpas = textoDeHashtags((await resposta.json()).hashtags || []);
      if (limpas !== novo.hashtags) { salvo.current = { ...novo, hashtags: limpas }; setTexto(atual => ({ ...atual, hashtags: limpas })); }
      setEstado('salvo');
    } catch (erro) { setAviso(erro.message); }
  };

  const sugerir = async () => {
    setAviso(''); setEstado('sugerindo');
    try {
      const resposta = await apiFetch('/publicacao/sugerir', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nome, termos: lerPreferencia('clippro_pipeline_termos', '') }),
      });
      const dados = doServidor(await resposta.json());
      if (textoCompleto(texto)) setAnterior(texto);
      salvo.current = dados;
      setTexto(dados);
      setEstado('salvo');
    } catch (erro) { setAviso(erro.message); setEstado('pronto'); }
  };

  const voltar = () => { const volta = anterior; setAnterior(null); setTexto(volta); salvar(volta); };

  const copiar = async (qual, valor) => {
    setCopiado(await copiarTexto(valor) ? qual : 'falhou');
  };

  const alterar = (chave, valor) => { setTexto(atual => ({ ...atual, [chave]: valor })); setEstado('pronto'); setCopiado(''); };

  const botaoCopiar = (qual, valor) => (
    <button type="button" disabled={!valor.trim()} onClick={() => copiar(qual, valor)}
      className="shrink-0 rounded-md border border-[#2a2140] px-2.5 py-1 text-[11px] font-bold text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200 disabled:opacity-40">
      {copiado === qual ? t('publicacao.copiado') : t('publicacao.copiar')}
    </button>
  );

  const temTexto = Boolean(textoCompleto(texto));
  const ocupado = estado === 'sugerindo' || estado === 'carregando';

  return (
    <>
      <button type="button" onClick={abrir}
        className="w-full rounded-md border border-cyan-400/50 bg-cyan-950/20 px-2 py-1.5 text-[11px] font-bold text-cyan-200 transition hover:border-cyan-300 hover:bg-cyan-950/40">
        {t('publicacao.abrir')}
      </button>
      <dialog ref={janela} onCancel={e => { e.preventDefault(); salvar(); setAberto(false); }} aria-labelledby={`${id}-janela`}
        className="m-auto w-[94vw] max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-purple-500 bg-[#0e0a1a] p-4 text-white shadow-2xl shadow-purple-950/60 backdrop:bg-black/80 sm:p-6">
        {aberto && <div className="flex flex-col gap-4">
          <div>
            <h3 id={`${id}-janela`} className="text-lg font-black">{t('publicacao.titulo')}</h3>
            <p className="text-xs text-slate-400">{rotulo}</p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{t('publicacao.dica')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={sugerir} disabled={ocupado}
              className="rounded-lg bg-gradient-to-r from-purple-600 to-cyan-600 px-4 py-2 text-sm font-bold text-white shadow transition hover:brightness-110 disabled:opacity-50">
              {estado === 'sugerindo' ? t('publicacao.sugerindo') : temTexto ? t('publicacao.sugerirDeNovo') : t('publicacao.sugerir')}
            </button>
            {anterior && <button type="button" onClick={voltar} className="text-xs font-semibold text-cyan-300 underline-offset-2 hover:underline">{t('publicacao.voltar')}</button>}
          </div>
          {aviso && <p role="alert" className="rounded-lg border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">{aviso}</p>}

          <div className="flex flex-col gap-1.5">
            <span className="flex items-center justify-between gap-2 text-xs font-bold text-slate-200">
              <span><label htmlFor={`${id}-titulo`}>{t('publicacao.campoTitulo')}</label> <span className="font-normal text-slate-500">{texto.titulo.length}/{LIMITE_TITULO}</span></span>
              {botaoCopiar('titulo', texto.titulo)}
            </span>
            <input id={`${id}-titulo`} value={texto.titulo} maxLength={LIMITE_TITULO} disabled={ocupado} onChange={e => alterar('titulo', e.target.value)} onBlur={() => salvar()} className={campo} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="flex items-center justify-between gap-2 text-xs font-bold text-slate-200">
              <span><label htmlFor={`${id}-descricao`}>{t('publicacao.campoDescricao')}</label> <span className="font-normal text-slate-500">{texto.descricao.length}/{LIMITE_DESCRICAO}</span></span>
              {botaoCopiar('descricao', texto.descricao)}
            </span>
            <textarea id={`${id}-descricao`} value={texto.descricao} maxLength={LIMITE_DESCRICAO} rows={4} disabled={ocupado} onChange={e => alterar('descricao', e.target.value)} onBlur={() => salvar()} className={`${campo} resize-y`} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="flex items-center justify-between gap-2 text-xs font-bold text-slate-200">
              <label htmlFor={`${id}-hashtags`}>{t('publicacao.campoHashtags')}</label>
              {botaoCopiar('hashtags', textoDeHashtags(listaDeHashtags(texto.hashtags)))}
            </span>
            <input id={`${id}-hashtags`} value={texto.hashtags} disabled={ocupado} placeholder={t('publicacao.exemploHashtags')} onChange={e => alterar('hashtags', e.target.value)} onBlur={() => salvar()} className={campo} />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1b1528] pt-4">
            <span aria-live="polite" className="text-xs text-slate-400">
              {copiado === 'falhou' ? t('publicacao.copiaFalhou') : copiado === 'tudo' ? t('publicacao.tudoCopiado') : estado === 'salvo' ? t('publicacao.salvo') : ''}
            </span>
            <div className="flex gap-2">
              <button type="button" disabled={!temTexto} onClick={() => copiar('tudo', textoCompleto(texto))}
                className="rounded-lg border border-cyan-400/70 bg-cyan-950/30 px-4 py-2 text-sm font-bold text-cyan-200 transition hover:bg-cyan-900/40 disabled:opacity-40">
                {t('publicacao.copiarTudo')}
              </button>
              <button type="button" onClick={() => { salvar(); setAberto(false); }}
                className="rounded-lg border border-[#2a2140] px-4 py-2 text-sm font-bold text-slate-200 transition hover:border-purple-400">
                {t('comum.fechar')}
              </button>
            </div>
          </div>
        </div>}
      </dialog>
    </>
  );
}
