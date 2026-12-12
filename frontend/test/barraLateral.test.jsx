// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { URL_RELATO } from '../src/relatarProblema';
import { BarraLateral } from '../src/components/layout/BarraLateral';
import { I18nContext } from '../src/i18n/useI18n';
import { DialogContext } from '../src/components/layout/useDialog';
import { traduzir } from '../src/i18n/traduzir';

// Barra lateral do modo Compacto: recolhida, os ícones navegam direto; o botão do topo abre e recolhe,
// e a escolha fica lembrada.

const t = (chave, variaveis) => traduzir('pt-BR', chave, variaveis);

function Barra(props) {
  return (
    <I18nContext.Provider value={{ idioma: 'pt-BR', setIdioma: vi.fn(), t }}>
      <DialogContext.Provider value={{ notify: vi.fn(), ask: vi.fn() }}>
        <BarraLateral abaAtiva="pipeline" setAbaAtiva={vi.fn()} limparCache={vi.fn()} {...props} />
      </DialogContext.Provider>
    </I18nContext.Provider>
  );
}

describe('BarraLateral', () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(cleanup);

  it('recolhida, cada ícone tem nome e navega sem abrir a barra', () => {
    window.localStorage.setItem('clippro_barra_aberta', 'false');
    const setAbaAtiva = vi.fn();
    render(<Barra setAbaAtiva={setAbaAtiva} />);
    fireEvent.click(screen.getByRole('button', { name: 'Revisão de Cortes' }));
    expect(setAbaAtiva).toHaveBeenCalledWith('revisao');
    expect(screen.getByRole('button', { name: 'Abrir a barra' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('o botão do topo abre e recolhe, e a escolha fica salva', () => {
    render(<Barra />);
    const botao = screen.getByRole('button', { name: 'Recolher' });
    expect(botao.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(botao);
    expect(window.localStorage.getItem('clippro_barra_aberta')).toBe('false');
  });

  it('a página atual é marcada e Limpar cache chama a limpeza, não a navegação', () => {
    const setAbaAtiva = vi.fn(), limparCache = vi.fn();
    render(<Barra abaAtiva="marca" setAbaAtiva={setAbaAtiva} limparCache={limparCache} />);
    expect(screen.getByRole('button', { name: /Marca do Canal/ }).getAttribute('aria-current')).toBe('page');
    fireEvent.click(screen.getByRole('button', { name: /Limpar cache/ }));
    expect(limparCache).toHaveBeenCalled();
    expect(setAbaAtiva).not.toHaveBeenCalled();
  });

  it('Apoiar mostra Pix, PayPal e Ko-fi com os links do projeto', () => {
    render(<Barra />);
    fireEvent.click(screen.getByRole('button', { name: /Apoiar o projeto/ }));
    expect(screen.getByRole('link', { name: 'Ko-fi' }).getAttribute('href')).toBe('https://ko-fi.com/serialhealer');
    expect(screen.getByRole('link', { name: 'Pix' }).getAttribute('href')).toBe('https://livepix.gg/serialhealer');
  });

  it('Relatar um problema fica logo acima de Apoiar e abre o formulário, sem navegar', async () => {
    const abrir = vi.fn();
    vi.stubGlobal('open', abrir);
    const setAbaAtiva = vi.fn();
    render(<Barra setAbaAtiva={setAbaAtiva} />);
    const relatar = screen.getByRole('button', { name: /Relatar um problema/ });
    expect(relatar.nextElementSibling).toBe(screen.getByRole('button', { name: /Apoiar o projeto/ }));
    fireEvent.click(relatar);
    await waitFor(() => expect(abrir).toHaveBeenCalledWith(URL_RELATO, '_blank', 'noopener'));
    expect(setAbaAtiva).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
  describe('espaço livre no disco', () => {
    const GB = 1024 ** 3;
    const disco = livre => ({ livre: livre * GB, total: 500 * GB, unidade: 'C:', minimo: 2 * GB, atencao: 10 * GB });

    it('mostra o livre do disco dos dados, sem aviso quando sobra espaço', () => {
      render(<Barra disco={disco(120.4)} />);
      const grupo = screen.getByRole('group', { name: 'Disco C: · 120.4 GB livres' });
      expect(grupo.textContent).toContain('120.4 GB livres');
      expect(grupo.getAttribute('title')).toContain('Cada corte ocupa cerca de 240 MB');
      expect(grupo.textContent).not.toContain('Limpar cache');
    });

    it('avisa em âmbar abaixo de 10 GB e em vermelho abaixo do mínimo da geração', () => {
      const { rerender } = render(<Barra disco={disco(6)} />);
      expect(screen.getByText('Pouco espaço: use Limpar cache ou exclua cortes.').className).toContain('text-amber-300');
      rerender(<Barra disco={disco(1.5)} />);
      expect(screen.getByText('Abaixo de 2.0 GB a geração não inicia. Use Limpar cache.').className).toContain('text-red-400');
    });

    it('recolhida, fica só a barrinha com tudo na dica; sem medição, nada aparece', () => {
      window.localStorage.setItem('clippro_barra_aberta', 'false');
      const { rerender } = render(<Barra disco={disco(6)} />);
      const grupo = screen.getByRole('group', { name: /Disco C:/ });
      expect(grupo.textContent).toBe('');
      expect(grupo.getAttribute('title')).toContain('Pouco espaço');
      rerender(<Barra disco={null} />);
      expect(screen.queryByRole('group', { name: /Disco/ })).toBeNull();
    });
  });
});
