import React, { useId } from 'react';

function PlatformSvg({ className, metallic, children, stroked = false, espessura = 1.8, viewBox = '0 0 24 24' }) {
  const id = useId();
  const color = metallic ? `url(#${id})` : 'currentColor';
  return <svg className={className} viewBox={viewBox} style={{ '--icon-fill': color }} fill={stroked ? 'none' : color}
    stroke={stroked ? color : undefined} strokeWidth={stroked ? espessura : undefined} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {metallic && <defs><linearGradient id={id} x1="0" y1="0" x2="0.8" y2="1">
      <stop offset="0" stopColor="#64748b" />
      <stop offset="0.25" stopColor="#e2e8f0" />
      <stop offset="0.46" stopColor="#ffffff" />
      <stop offset="0.5" stopColor="#94a3b8" />
      <stop offset="0.72" stopColor="#cbd5e1" />
      <stop offset="1" stopColor="#64748b" />
    </linearGradient></defs>}
    {children}
  </svg>;
}

export function BellIcon({ className = 'w-5 h-5', metallic = false }) {
  return <PlatformSvg className={className} metallic={metallic}>
    <path d="M12 2a1.6 1.6 0 0 1 1.6 1.6v.5A6.5 6.5 0 0 1 18.5 10.5v3.8l1.8 2.6a1 1 0 0 1-.8 1.6H4.5a1 1 0 0 1-.8-1.6l1.8-2.6v-3.8A6.5 6.5 0 0 1 10.4 4.1v-.5A1.6 1.6 0 0 1 12 2Z" />
    <path d="M9.2 19.6h5.6a2.8 2.8 0 0 1-5.6 0Z" />
  </PlatformSvg>;
}

export function FolderIcon({ className = 'w-4 h-4', metallic = false }) {
  return <PlatformSvg className={className} metallic={metallic}>
    <path d="M2 6a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2v2H2V6Zm0 6h20v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7Z" />
  </PlatformSvg>;
}

export function ClickCursorIcon({ className = 'w-5 h-5', metallic = false }) {
  return <PlatformSvg className={className} metallic={metallic}>
    <path d="M8 7v15l4-4 3.2 5 3-1.8-3.2-5.1H21L8 7Z" />
    <path d="M7 1v3M2 4l2.5 1.5M1 9h3M3 14l2-2M12 3l-2 2" fill="none" stroke="var(--icon-fill)" strokeWidth="1.8" />
  </PlatformSvg>;
}

export function GlobeIcon({ className = 'w-4 h-4', metallic = false }) {
  return <PlatformSvg className={className} metallic={metallic} stroked>
    <circle cx="12" cy="12" r="9" />
    <ellipse cx="12" cy="12" rx="4" ry="9" />
    <path d="M3 12h18M5 6.5c4 2 10 2 14 0M5 17.5c4-2 10-2 14 0" />
  </PlatformSvg>;
}

export function TwitchIcon({ className = "w-4 h-4", metallic = false }) {
  return (
    <PlatformSvg className={className} metallic={metallic}>
      <path d="M11.571 4.714h1.714v5.143H11.571zm4.714 0h1.714v5.143H16.285zM6.857 1.714L3.429 5.143v13.714h4.286V22.286l3.428-3.429h3.429l5.143-5.143V1.714H6.857zm12 12l-3.428 3.429h-3.429l-3 3v-3H5.714V3.429h13.143v10.285z"/>
    </PlatformSvg>
  );
}

export function KickIcon({ className = "w-4 h-4", metallic = false }) {
  return (
    <PlatformSvg className={className} metallic={metallic}>
      <path d="M3 3h6v6h3V6h3V3h6v6h-3v3h-3v3h3v3h3v3h-6v-3h-3v-3H9v6H3z"/>
    </PlatformSvg>
  );
}

export function YouTubeIcon({ className = "w-4 h-4", metallic = false }) {
  return (
    <PlatformSvg className={className} metallic={metallic}>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </PlatformSvg>
  );
}

export function InstagramIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
    </svg>
  );
}

export function TikTokIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
    </svg>
  );
}

export function BiliBiliIcon({ className = 'w-5 h-5' }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="m6 2 4 4m8-4-4 4" /><rect x="2" y="6" width="20" height="15" rx="3" />
    <path d="m6 11 3 1m6 0 3-1M9 16l3 1 3-1" />
  </svg>;
}

// Ícones da barra lateral do modo Compacto: formas cheias, no mesmo prata metálico do sino.
const ICONES_NAVEGACAO = {
  pipeline: <path fillRule="evenodd" d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm6 4.5v7l6-3.5-6-3.5Z" />,
  revisao: <path d="M15.2 3.6a2 2 0 0 1 2.8 0l2.4 2.4a2 2 0 0 1 0 2.8L9 20.2 3 21l.8-6L15.2 3.6Z" />,
  // Edição de Cortes: a claquete.
  edicao: <><path d="M3 10.5h18V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-8.5Z" />
    <path d="M2.6 6.2 18.4 2l.9 3.4L3.5 9.6l-.9-3.4Zm4 .9 2.3-.6 1.6 2.3-2.3.6-1.6-2.3Zm5.1-1.4 2.3-.6 1.6 2.3-2.3.6-1.6-2.3Z" fillRule="evenodd" /></>,
  marca: <path fillRule="evenodd" d="M12 2a10 10 0 0 0 0 20c1.4 0 2-1 2-2 0-1.4-1.2-1.6-1.2-2.8 0-1 .8-1.7 1.8-1.7H17a5 5 0 0 0 5-5C22 6 17.5 2 12 2Zm-5 11a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3-4.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z" />,
  social: <path d="M2.5 11.2 20.6 3.4a.8.8 0 0 1 1 1L13.8 22.5a.8.8 0 0 1-1.5-.1l-2.2-7.7-7.6-2a.8.8 0 0 1 0-1.5Z" />,
  copyright: <path fillRule="evenodd" d="M12 2 20 5v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5l8-3Zm2.6 7.6a3.4 3.4 0 1 0 0 4.8l-1.2-1.1a1.8 1.8 0 1 1 0-2.6l1.2-1.1Z" />,
  passos: <path d="M5 2h1.8v1.2H19l-2.5 4.4L19 12H6.8v10H5V2Z" />,
  comoUsar: <path fillRule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 13.6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6ZM12 5.6a3.7 3.7 0 0 0-3.7 3.5h2.1a1.6 1.6 0 1 1 2.3 1.4c-1 .5-1.7 1.4-1.7 2.6v.6h2v-.5c0-.4.2-.7.6-.9A3.6 3.6 0 0 0 12 5.6Z" />,
  novidades: <><path d="M11 2c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Z" /><path d="M19 14c.3 2 1 2.7 3 3-2 .3-2.7 1-3 3-.3-2-1-2.7-3-3 2-.3 2.7-1 3-3Z" /></>,
  hardware: <path fillRule="evenodd" d="M8 2h1.6v2h4.8V2H16v2h2a2 2 0 0 1 2 2v2h2v1.6h-2v4.8h2V16h-2v2a2 2 0 0 1-2 2h-2v2h-1.6v-2H9.6v2H8v-2H6a2 2 0 0 1-2-2v-2H2v-1.6h2V9.6H2V8h2V6a2 2 0 0 1 2-2h2V2Zm1 7v6h6V9H9Z" />,
  limparCache: <path d="M9 2h6l1 2h4v2H4V4h4l1-2ZM5 8h14l-1.2 12.2A2 2 0 0 1 15.8 22H8.2a2 2 0 0 1-2-1.8L5 8Z" />,
  // Inseto (bug): o botão Relatar um problema.
  relatar: <path fillRule="evenodd" d="M8.6 3.4 10.1 5a4.2 4.2 0 0 1 3.8 0l1.5-1.6 1.2 1.1-1.3 1.4A4 4 0 0 1 16.2 8H7.8a4 4 0 0 1 .9-2.1L7.4 4.5l1.2-1.1ZM6.4 9.4h11.2v5.4a5.6 5.6 0 0 1-11.2 0V9.4Zm4.8 1.4v8.4h1.6v-8.4h-1.6ZM2.6 10.8h2.8v1.6H2.6v-1.6Zm16 0h2.8v1.6h-2.8v-1.6ZM3 17.6l2.8-1.2.6 1.5-2.8 1.2-.6-1.5Zm14.6.3.6-1.5 2.8 1.2-.6 1.5-2.8-1.2Z" />,
  apoiar: <path d="M12 21s-8.5-5.2-8.5-11.2A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 3.2C20.5 15.8 12 21 12 21Z" />,
  disco: <path fillRule="evenodd" d="M5 4h14l3 9v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5l3-9Zm-1 11v3h16v-3H4Zm13 .5h2v2h-2v-2Z" />,
  barra: <path d="M3 4h2v16H3V4Zm6 7h8.2l-3.6-3.6L15 6l6 6-6 6-1.4-1.4 3.6-3.6H9v-2Z" />,
  // Efeitos da aba ③ do Editar Corte e os controles do player dela.
  velocidade: <path d="M2.5 5.5v13l8.8-6.5-8.8-6.5Zm9.2 0v13l8.8-6.5-8.8-6.5ZM20.6 5h1.9v14h-1.9V5Z" />,
  remover: <path fillRule="evenodd" d="M6.5 2.5a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2Zm0 2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Zm0 9.8a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2Zm0 2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2ZM9.6 8.3l12.2 10-1.4 1.6L8.6 10l1-1.7Zm-1 5.7L20.4 4.1l1.4 1.6-12.2 10-1-1.7Z" />,
  zoom: <path fillRule="evenodd" d="M10.5 2a8.5 8.5 0 0 1 6.8 13.6l4.6 4.6-1.7 1.7-4.6-4.6A8.5 8.5 0 1 1 10.5 2Zm0 2.4a6.1 6.1 0 1 0 0 12.2 6.1 6.1 0 0 0 0-12.2ZM9.5 7h2v2.5H14v2h-2.5V14h-2v-2.5H7v-2h2.5V7Z" />,
  tremor: <><path fillRule="evenodd" d="M9 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2.2v13.6h6V5.2H9Z" />
    <path d="M4 6.5 2.3 9 4 11.5 2.3 14 4 16.5M20 6.5 21.7 9 20 11.5l1.7 2.5-1.7 2.5" fill="none" stroke="var(--icon-fill)" strokeWidth="1.6" /></>,
  // Replay: seta que volta, com o "play" no meio.
  replay: <><path d="M12 3.2a8.8 8.8 0 1 1-8.6 10.6h2.3A6.6 6.6 0 1 0 7.4 7.3L10 9.9H2.6V2.5l3.2 3.2A8.7 8.7 0 0 1 12 3.2Z" />
    <path d="M10.2 9.3v6.4l5-3.2-5-3.2Z" /></>,
  // Replay lento: a seta que volta, com uma ampulheta no meio.
  replayLento: <><path d="M12 3.2a8.8 8.8 0 1 1-8.6 10.6h2.3A6.6 6.6 0 1 0 7.4 7.3L10 9.9H2.6V2.5l3.2 3.2A8.7 8.7 0 0 1 12 3.2Z" />
    <path d="M9.4 8.4h5.2v1.4l-1.8 2.2 1.8 2.2v1.4H9.4v-1.4l1.8-2.2-1.8-2.2V8.4Z" /></>,
  // Rampa de velocidade: a curva que sobe aos poucos, com a seta no fim.
  rampa: <><path d="M2 19.5h20v2H2v-2Z" />
    <path d="M3 16.5c5.5 0 6.5-9 14.5-9.6" fill="none" stroke="var(--icon-fill)" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M15.6 3.2 21.5 6.6l-5.4 4.1-.5-7.5Z" /></>,
  // Congelar: floco de neve.
  congelar: <path d="M11 1.5h2v4.1l2.3-2.3 1.4 1.4L13 8.4v2.9l2.5-1.5 1.3-5 1.9.5-.8 3.1 3.6-2.1 1 1.7-3.6 2.1 3.1.8-.5 1.9-5-1.3L14 12l2.5 1.5 5-1.3.5 1.9-3.1.8 3.6 2.1-1 1.7-3.6-2.1.8 3.1-1.9.5-1.3-5L13 12.7v2.9l3.7 3.7-1.4 1.4-2.3-2.3v4.1h-2v-4.1l-2.3 2.3-1.4-1.4 3.7-3.7v-2.9l-2.5 1.5-1.3 5-1.9-.5.8-3.1-3.6 2.1-1-1.7 3.6-2.1-3.1-.8.5-1.9 5 1.3L10 12l-2.5-1.5-5 1.3L2 9.9l3.1-.8-3.6-2.1 1-1.7 3.6 2.1-.8-3.1 1.9-.5 1.3 5L11 11.3V8.4L7.3 4.7l1.4-1.4L11 5.6V1.5Z" />,
  // Glitch: a tela partida em faixas deslocadas.
  glitch: <path d="M2 4h12v3H2V4Zm6 4.5h14v3H8v-3ZM3 13h11v3H3v-3Zm7 4.5h11v3H10v-3ZM16 4h3v3h-3V4ZM2 8.5h4v3H2v-3Z" />,
  som: <><path d="M3 8.8h4L12.5 4v16L7 15.2H3V8.8Z" />
    <path d="M15.6 8.6a4.8 4.8 0 0 1 0 6.8M18.6 5.6a9 9 0 0 1 0 12.8" fill="none" stroke="var(--icon-fill)" strokeWidth="1.9" /></>,
  imagem: <path fillRule="evenodd" d="M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2v10.4l4.5-4.5 4 4 3-3 4.5 4.5V5H4Zm11 1.4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" />,
  transicao: <path fillRule="evenodd" d="M2.5 3.5h11v11h-11v-11Zm8 6h11v11h-11v-11Z" />,
  flash: <path d="M13.8 1.5 4.5 13.6h6.2L9.4 22.5l10.1-12.8h-6.4l.7-8.2Z" />,
  escurecer: <path fillRule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Zm0 2.2v15.6a7.8 7.8 0 0 0 0-15.6Z" />,
  desfoque: <><circle cx="12" cy="12" r="4.2" /><circle cx="12" cy="12" r="7.4" fill="none" stroke="var(--icon-fill)" strokeWidth="1.4" strokeDasharray="2.2 2.4" opacity=".75" />
    <circle cx="12" cy="12" r="10.2" fill="none" stroke="var(--icon-fill)" strokeWidth="1.2" strokeDasharray="1.4 3" opacity=".45" /></>,
  tocar: <path d="M7 4.2v15.6L19.8 12 7 4.2Z" />,
  pausar: <path d="M6 4h4.2v16H6V4Zm7.8 0H18v16h-4.2V4Z" />,
};

export function NavIcon({ nome, className = 'h-[18px] w-[18px] shrink-0', metallic = true }) {
  return <PlatformSvg className={className} metallic={metallic}>{ICONES_NAVEGACAO[nome]}</PlatformSvg>;
}

// Modos da Seleção dos cortes, no carrossel do Pipeline: o ativo na cor do modo, os vizinhos metálicos.
const ICONES_MODO = {
  hibrido: <><circle cx="9" cy="12" r="5.5" /><circle cx="15" cy="12" r="5.5" /></>,
  contexto: <><path d="M12 3 3 7.5l9 4.5 9-4.5z" /><path d="m3 12 9 4.5 9-4.5" /><path d="m3 16.5 9 4.5 9-4.5" /></>,
  picos: <path d="M2 12h3l2-5 3 12 3-16 3 13 2-4h4" />,
  manual: <><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12" /></>,
};

export function ModoIcon({ modo, className = 'h-8 w-8', metallic = true }) {
  return <PlatformSvg className={className} metallic={metallic} stroked>{ICONES_MODO[modo]}</PlatformSvg>;
}

/** Chevron metálico, sem círculo em volta (setas do carrossel). */
export function SetaIcon({ direcao = 'direita', className = 'h-full w-full' }) {
  return <PlatformSvg className={className} metallic stroked espessura={2.6} viewBox="0 0 16 24">
    <path d={direcao === 'esquerda' ? 'M11 3 3 12l8 9' : 'M5 3l8 9-8 9'} />
  </PlatformSvg>;
}
