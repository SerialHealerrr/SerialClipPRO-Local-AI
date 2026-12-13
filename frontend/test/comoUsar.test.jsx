// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { GuideTab } from '../src/components/tabs/GuideTab';
import { renderizar } from './telas';
import versoesDoGuia from 'virtual:guia-versoes';

// Como Usar: uma seção cuja imagem ainda não existe mostra um aviso no lugar; a seção seguinte volta
// a mostrar a própria imagem, sem herdar o aviso.

describe('GuideTab', () => {
  beforeEach(() => { Element.prototype.scrollIntoView ??= () => {}; });
  afterEach(cleanup);

  it('imagem que falha vira aviso só na seção dela', () => {
    renderizar(<GuideTab />);
    fireEvent.error(screen.getByRole('img'));
    expect(screen.getByText('Imagem de exemplo em breve.')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'A interface' }));
    expect(screen.getByRole('img').getAttribute('src')).toBe(`/guia/interface.pt-BR.png?v=${versoesDoGuia['interface.pt-BR.png']}`);
    // O endereço leva a impressão do conteúdo: imagem trocada, endereço novo.
    expect(versoesDoGuia['interface.pt-BR.png']).toMatch(/^[0-9a-f]{10}$/);
    expect(screen.queryByText('Imagem de exemplo em breve.')).toBeNull();
  });

  it('Meus trechos vem logo depois da Curadoria e abre pelo botão da seção', () => {
    renderizar(<GuideTab secao={{ id: 'trechos' }} />);
    expect(screen.getByRole('img').getAttribute('src')).toBe(`/guia/trechos.pt-BR.png?v=${versoesDoGuia['trechos.pt-BR.png']}`);
    expect(screen.getByText('Como juntar trechos de vários vídeos?')).toBeTruthy();
    const botoes = screen.getAllByRole('button').map(botao => botao.textContent);
    expect(botoes.indexOf('Meus trechos')).toBe(botoes.indexOf('Curadoria') + 1);
  });
});
