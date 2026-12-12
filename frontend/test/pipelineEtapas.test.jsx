// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { PipelineEmEtapas, ResumoEtapas } from '../src/components/pipeline/PipelineEmEtapas';
import { renderizar } from './telas';

// Pipeline em etapas (opcional): Origem → Formato → Análise → Momentos, sem pular a escolha do vídeo.

const paineis = {
  origem: <p>painel origem</p>, formato: <p>painel formato</p>,
  analise: <p>painel análise</p>, momentos: <p>painel momentos</p>,
};

function Etapas({ semVideo = false, semTrechos = false, painelCompleto = () => {} }) {
  const [etapa, setEtapa] = useState('origem');
  const bloqueio = {
    origem: semVideo ? 'Escolha um vídeo ou cole um link para continuar.' : null,
    formato: null,
    analise: semTrechos ? 'Marque pelo menos um trecho para gerar os cortes.' : null,
    momentos: null,
  };
  return <PipelineEmEtapas etapa={etapa} setEtapa={setEtapa} bloqueio={bloqueio} paineis={{
    ...paineis,
    momentos: <ResumoEtapas setEtapa={setEtapa} itens={[{ etapa: 'origem', rotulo: 'Vídeo', valor: 'live.mp4' }]} />,
  }} painelCompleto={painelCompleto} />;
}

const aba = nome => screen.getByRole('tab', { name: new RegExp(nome) });
const visivel = texto => !screen.getByText(texto).closest('[role=tabpanel]').classList.contains('hidden');

describe('Pipeline em etapas', () => {
  beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });

  it('sem vídeo, o Próximo fica bloqueado com o motivo e os passos seguintes não abrem', () => {
    renderizar(<Etapas semVideo />);
    expect(screen.getByRole('button', { name: /Próximo: ② Formato/ }).disabled).toBe(true);
    expect(screen.getByRole('status').textContent).toBe('Escolha um vídeo ou cole um link para continuar.');
    for (const nome of ['Formato', 'Análise', 'Momentos']) expect(aba(nome).disabled).toBe(true);
  });

  it('com o vídeo, avança passo a passo e marca os anteriores como prontos', () => {
    renderizar(<Etapas />);
    expect(visivel('painel origem')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Próximo: ② Formato/ }));
    expect(visivel('painel formato')).toBe(true);
    expect(visivel('painel origem')).toBe(false);
    expect(aba('Origem').textContent).toContain('✓');
    fireEvent.click(screen.getByRole('button', { name: /Voltar/ }));
    expect(aba('Origem').getAttribute('aria-selected')).toBe('true');
  });

  it('os passos ficam montados ao trocar (o Estúdio não perde o que não foi salvo)', () => {
    renderizar(<Etapas />);
    fireEvent.click(aba('Análise'));
    expect(screen.getByText('painel origem')).toBeTruthy();
    expect(screen.getByText('painel formato')).toBeTruthy();
  });

  it('modo manual sem trechos não chega ao ④', () => {
    renderizar(<Etapas semTrechos />);
    fireEvent.click(aba('Análise'));
    expect(screen.getByRole('button', { name: /Próximo: ④ Momentos/ }).disabled).toBe(true);
    expect(aba('Momentos').disabled).toBe(true);
  });

  it('as setas trocam de passo, e o Alterar do resumo volta ao passo certo', () => {
    renderizar(<Etapas />);
    fireEvent.keyDown(aba('Origem'), { key: 'ArrowRight' });
    expect(aba('Formato').getAttribute('aria-selected')).toBe('true');
    fireEvent.click(aba('Momentos'));
    fireEvent.click(screen.getByRole('button', { name: 'Alterar' }));
    expect(aba('Origem').getAttribute('aria-selected')).toBe('true');
  });

  it('Painel completo leva à visão de sempre', () => {
    const painelCompleto = vi.fn();
    renderizar(<Etapas painelCompleto={painelCompleto} />);
    fireEvent.click(screen.getByRole('button', { name: 'Painel completo' }));
    expect(painelCompleto).toHaveBeenCalledTimes(1);
  });
});
