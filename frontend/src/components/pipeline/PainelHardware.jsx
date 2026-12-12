import React, { useEffect } from 'react';
import { apiFetch } from '../../api';
import { useI18n } from '../../i18n/useI18n';
import { copiarTexto } from '../../copiarTexto';

// Versão, Windows, hardware, IA e os últimos erros num clique, prontos para colar numa Issue.
// `soBotao`: só o botão, com a dica ao passar o mouse (no cabeçalho do Monitoramento, no Compacto).
export function CopiarDiagnostico({ soBotao = false }) {
  const { t } = useI18n();
  const [estado, setEstado] = React.useState('pronto');
  useEffect(() => {
    if (estado !== 'copiado' && estado !== 'falhou') return undefined;
    const espera = setTimeout(() => setEstado('pronto'), 4000);
    return () => clearTimeout(espera);
  }, [estado]);
  const copiar = async () => {
    setEstado('copiando');
    try {
      const { texto } = await (await apiFetch('/diagnostico')).json();
      setEstado(await copiarTexto(texto) ? 'copiado' : 'falhou');
    } catch {
      setEstado('falhou');
    }
  };
  const rotulo = {
    pronto: t('pipeline.copiarDiagnostico'), copiando: t('pipeline.diagnosticoCopiando'),
    copiado: t('pipeline.diagnosticoCopiado'), falhou: t('pipeline.diagnosticoFalhou'),
  }[estado];
  const botao = (
      <button type="button" onClick={copiar} disabled={estado === 'copiando'} aria-live="polite"
        title={soBotao ? t('pipeline.diagnosticoDica') : undefined}
        className={`shrink-0 px-3 py-1.5 text-xs rounded-lg font-bold border transition-colors disabled:opacity-60 ${
          estado === 'copiado' ? 'border-[#b3ff33]/70 text-[#b3ff33] bg-[#b3ff33]/10'
            : estado === 'falhou' ? 'border-red-500/70 text-red-300 bg-red-500/10'
              : 'border-cyan-500/50 text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20'}`}>
        {rotulo}
      </button>
  );
  if (soBotao) return botao;
  return (
    <div className="mt-3 flex items-center justify-between gap-3">
      <p className="text-[11px] leading-snug text-slate-500">{t('pipeline.diagnosticoDica')}</p>
      {botao}
    </div>
  );
}

// Painel 3: encoder e modelo de IA em uso, a pasta de exportação e o atalho para a Revisão de Legendas.
export function PainelHardware({ statusInfo, estadoOllama }) {
  const { t } = useI18n();
  const indisponivel = estadoOllama === 'fechado' || estadoOllama === 'modeloAusente';
  const modeloAusente = estadoOllama === 'modeloAusente';
  // Modelo da curadoria em uso (escolhido em Primeiros Passos); a aba é remontada ao voltar para ela.
  const [modeloIA, setModeloIA] = React.useState('');
  useEffect(() => {
    let ativo = true;
    apiFetch('/ia').then(r => r.json()).then(dados => {
      if (!ativo) return;
      const instalado = dados.instalados?.find(m => m.id === dados.modelo_id);
      setModeloIA(instalado?.nome || dados.modelo);
    }).catch(() => { /* backend fora do ar: o card fica com o traço */ });
    return () => { ativo = false; };
  }, []);

  return (
    <div className="min-w-0 flex flex-col gap-3">
    <div className="bg-[#0a0712] border border-[#1b1528] p-5 rounded-2xl shadow-xl flex flex-col justify-between">
      <div>
        <h2 className="text-sm font-bold uppercase tracking-wider mb-3 text-slate-200 flex items-center gap-2">
          <span></span> {t('pipeline.hardwarePastas')}
        </h2>
        <div className="flex flex-col gap-2.5 text-xs font-mono">
          <div className="bg-[#0e0a1a] border border-[#1f1633] p-2.5 rounded-xl flex justify-between items-center">
            <span className="text-slate-400">{t('pipeline.encoder')}</span>
            <span className="text-[#b3ff33] font-bold text-right" role="status">{statusInfo.encoder_tentativa ? t('pipeline.testandoEncoder', { encoder: statusInfo.encoder_tentativa }) : statusInfo.encoder || t('pipeline.aguardandoRender')}</span>
          </div>
          <div className="bg-[#0e0a1a] border border-[#1f1633] p-2.5 rounded-xl flex justify-between items-center">
            <span className="text-slate-400">{t('pipeline.iaEngine')}</span>
            <span className="text-cyan-400 font-bold text-right">{modeloIA || '—'}</span>
          </div>
          {/* Serviço indisponível em vermelho; modelo ausente em amarelo. */}
          <div title={indisponivel ? t(`pipeline.ollamaDica.${estadoOllama}`) : undefined}
            className={`bg-[#0e0a1a] border p-2.5 rounded-xl flex justify-between items-center ${modeloAusente ? 'border-amber-400/80' : indisponivel ? 'border-red-500/80' : 'border-[#1f1633]'}`}>
            <span className="text-slate-400">{t('pipeline.ollama')}</span>
            <span role="status" className={`font-bold text-right ${modeloAusente ? 'text-amber-300' : indisponivel ? 'text-red-300' : 'text-cyan-400'}`}>
              {estadoOllama ? t(`pipeline.ollamaEstado.${estadoOllama}`) : '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-[#0e0a1a] border border-[#1f1633] p-3 rounded-xl flex items-center justify-between mt-4">
        <span className="text-xs font-mono text-slate-400">{t('pipeline.exportSeguro')}</span>
        <span className="text-xs font-mono font-bold text-cyan-400">Cortes_Exportados</span>
      </div>
      <CopiarDiagnostico />
    </div>
    </div>
  );
}
