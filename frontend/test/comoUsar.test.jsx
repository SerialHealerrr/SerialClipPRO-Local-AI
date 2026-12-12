// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { GuideTab } from '../src/components/tabs/GuideTab';
import { renderizar } from './telas';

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
    expect(screen.getByRole('img').getAttribute('src')).toBe('/guia/interface.pt-BR.png');
    expect(screen.queryByText('Imagem de exemplo em breve.')).toBeNull();
  });
});
