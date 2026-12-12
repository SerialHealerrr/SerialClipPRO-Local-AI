// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { BarraLateral } from '../src/components/layout/BarraLateral';
import { URL_RELATO } from '../src/relatarProblema';
import { version } from '../../version.json';
import { renderizar } from './telas';

// Relatar um problema: abre o formulário de bug do GitHub com a versão preenchida, sem copiar nada.

// O botão fica na barra lateral, logo acima do Apoiar.
const Barra = () => <BarraLateral abaAtiva="pipeline" setAbaAtiva={() => {}} limparCache={() => {}} />;

describe('Relatar um problema', () => {
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); delete window.pywebview; });

  it('o endereço é o formulário de bug do repositório, com a versão do app', () => {
    expect(URL_RELATO).toBe('https://github.com/denishark333/SerialClipPRO-Local-AI/issues/new'
      + `?template=bug_report.yml&version=${version}`);
  });

  it('no navegador comum, abre o formulário numa aba nova', async () => {
    const abrir = vi.fn();
    vi.stubGlobal('open', abrir);
    renderizar(<Barra />);
    fireEvent.click(screen.getByRole('button', { name: 'Relatar um problema' }));
    await waitFor(() => expect(abrir).toHaveBeenCalledWith(URL_RELATO, '_blank', 'noopener'));
  });

  it('no app desktop, pede à ponte e avisa se o navegador não abrir', async () => {
    const ponte = vi.fn(async () => false);
    window.pywebview = { api: { abrir_relato: ponte } };
    const notify = vi.fn();
    renderizar(<Barra />, { notify });
    fireEvent.click(screen.getByRole('button', { name: 'Relatar um problema' }));
    await waitFor(() => expect(notify).toHaveBeenCalledWith('Não foi possível abrir o navegador.', 'Relatar um problema'));
    expect(ponte).toHaveBeenCalledWith(URL_RELATO);
  });
});
