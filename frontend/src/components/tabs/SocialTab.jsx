import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../api';
import { BiliBiliIcon, KickIcon, TwitchIcon, TikTokIcon, InstagramIcon, YouTubeIcon } from '../icons/Icons';
import { useI18n } from '../../i18n/useI18n';
import { TituloCompacto } from '../layout/TituloCompacto';
const colors = { kick: 'text-[#53fc18]', twitch: 'text-[#a970ff]', youtube: 'text-red-500', instagram: 'text-pink-400', tiktok: 'text-cyan-300' };
const icons = { kick: KickIcon, twitch: TwitchIcon, tiktok: TikTokIcon, instagram: InstagramIcon, youtube: YouTubeIcon };
// Ordem dos cartões: as plataformas que aceitam o corte como vídeo primeiro.
const ORDEM = ['youtube', 'tiktok', 'instagram', 'kick', 'twitch'];
const PASSOS = [
  { chave: 'exportar', cor: 'text-cyan-300 border-cyan-400/40 bg-cyan-400/10' },
  { chave: 'abrir', cor: 'text-lime-300 border-lime-400/40 bg-lime-400/10' },
  { chave: 'enviar', cor: 'text-fuchsia-300 border-fuchsia-400/40 bg-fuchsia-400/10' },
];

// Publicar: os sites oficiais numa janela do app (o login fica salvo); o envio é feito pelo próprio site.
export function SocialTab() {
  const { t } = useI18n();
  const [platforms, setPlatforms] = useState([]);
  const [message, setMessage] = useState('');
  // Plataformas com conta logada no app (só no app desktop): atualiza ao abrir a aba e ao voltar para a janela.
  const [logado, setLogado] = useState({});
  useEffect(() => {
    if (!window.pywebview?.api?.sessoes) return undefined;
    const conferir = () => window.pywebview.api.sessoes().then(setLogado).catch(() => {});
    conferir();
    window.addEventListener('focus', conferir);
    return () => window.removeEventListener('focus', conferir);
  }, []);
  useEffect(() => {
    let active = true;
    apiFetch('/social').then(r => r.json()).then(data => {
      if (active) setPlatforms([...data.plataformas].sort((a, b) => ORDEM.indexOf(a.id) - ORDEM.indexOf(b.id)));
    }).catch(e => { if (active) setMessage(e.message); });
    return () => { active = false; };
  }, []);
  async function open(platform, external = false) {
    try {
      if (window.pywebview?.api?.abrir_rede) {
        await window.pywebview.api.abrir_rede(platform.id, external);
      } else {
        window.open(platform.url, '_blank', 'noopener,noreferrer');
      }
    } catch (e) { setMessage(t('social.erroAbrir', { erro: e.message })); }
  }
  async function abrirPasta() {
    try { await apiFetch('/abrir-pasta-exportados', { method: 'POST' }); }
    catch (e) { setMessage(t('pipeline.erroAbrirPasta', { erro: e.message })); }
  }
  // Sem card externo: os cards de dentro ficam direto na página, com o título padrão.
  return <section className={"flex flex-col gap-5"}>
    <TituloCompacto titulo={t('social.titulo')} subtitulo={t('social.descricao')} secao="publicar" />

    <ol className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {PASSOS.map(({ chave, cor }) => (
        <li key={chave} className={`rounded-xl border p-3 text-center ${cor}`}>
          <p className="text-sm font-bold">{t(`social.passos.${chave}.titulo`)}</p>
          <p className="text-[13px] text-slate-300 mt-1 leading-snug">{t(`social.passos.${chave}.texto`)}</p>
        </li>
      ))}
    </ol>

    <div className="flex justify-center">
      <button type="button" onClick={abrirPasta} title={t('pipeline.abrirPastaDica')}
        className="rounded-xl border border-cyan-400/50 bg-cyan-950/40 px-4 py-2 text-sm font-bold text-cyan-200 hover:bg-cyan-900/50">
        {t('social.abrirPasta')}
      </button>
    </div>

    <p role="status" className="text-sm text-cyan-300 text-center empty:hidden">{message}</p>

    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {platforms.map(platform => {
        const Icon = icons[platform.id];
        return <div key={platform.id} className="bg-[#0e0a1a] border border-[#1f1633] p-5 rounded-xl flex flex-col gap-3">
          <h3 className="font-bold flex items-center gap-2">{Icon && <Icon className={`w-8 h-8 shrink-0 ${colors[platform.id]}`} />}{platform.titulo}</h3>
          <p className="text-sm text-slate-300 leading-relaxed flex-1">{t(`social.resumos.${platform.id}`)}</p>
          <div className="flex items-center gap-3">
            <button className="rounded-xl bg-purple-700 hover:bg-purple-600 px-4 py-2 text-sm font-bold" onClick={() => open(platform)}>{t('social.abrirSite')}</button>
            {logado[platform.id] && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/50 bg-lime-950/30 px-2.5 py-0.5 text-xs font-semibold text-lime-300">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-lime-300" />{t('social.logado')}
              </span>
            )}
            <span className="ml-auto self-end"><button className="shrink-0 text-[11px] text-slate-500 underline decoration-dotted underline-offset-2 hover:text-slate-300" onClick={() => open(platform, true)}>{t('social.abrirNavegador')}</button></span>
          </div>
        </div>;
      })}
      <div className="bg-[#0e0a1a] border border-[#1f1633] p-5 rounded-xl"><h3 className="font-bold flex items-center gap-2"><BiliBiliIcon className="w-8 h-8 text-[#00a1d6]" />BiliBili</h3><p className="text-slate-400 text-sm mt-2">{t('social.emBreve')}</p></div>
    </div>
  </section>;
}
