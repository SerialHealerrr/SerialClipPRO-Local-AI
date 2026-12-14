// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { GaleriaCortes } from '../src/components/pipeline/GaleriaCortes';
import { PainelMonitoramento } from '../src/components/pipeline/PainelMonitoramento';
import { ComProvedores, fetchFalso, renderizar } from './telas';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete window.pywebview;
});

// ---------------------------------------------------------------- Monitoramento

const STATUS = { status: '', etapa: 0, progresso_pct: 0, tempo_decorrido: '', tempo_total: '' };

describe('Pipeline: monitoramento', () => {
  it('parado, diz que está pronto; ao terminar, que concluiu', () => {
    const { rerender } = renderizar(<PainelMonitoramento statusInfo={STATUS} carregando={false} />);
    expect(screen.getAllByRole('status')[0].textContent).toBe('Pronto para iniciar');
    rerender(<ComProvedores>
      <PainelMonitoramento statusInfo={{ ...STATUS, progresso_pct: 100, tempo_total: '12:34' }} carregando={false} />
    </ComProvedores>);
    expect(screen.getAllByRole('status')[0].textContent).toBe('Processamento concluído');
    expect(screen.getByText('100%')).toBeTruthy();
    expect(screen.getByText('12:34')).toBeTruthy();
  });

  it('durante a execução, mostra a etapa atual e o tempo', () => {
    renderizar(<PainelMonitoramento carregando
      statusInfo={{ ...STATUS, status: 'Transcrevendo o áudio...', progresso_pct: 42, tempo_decorrido: '03:10' }} />);
    expect(screen.getAllByRole('status')[0].textContent).toBe('Transcrevendo o áudio...');
    expect(screen.getByText('42%')).toBeTruthy();
    expect(screen.getByText('03:10')).toBeTruthy();
  });

  it('um erro aparece em vermelho, com a frase inteira nos detalhes', () => {
    const erro = 'O YouTube bloqueou temporariamente esta rede.';
    renderizar(<PainelMonitoramento carregando={false} statusInfo={{ ...STATUS, etapa: -1, status: erro }} />);
    const status = screen.getAllByRole('status')[0];
    expect(status.textContent).toBe(erro);
    expect(status.className).toContain('text-rose-300');
    expect(screen.getAllByText(erro)).toHaveLength(2);
  });

  it('cancelado não é erro: não fica vermelho', () => {
    renderizar(<PainelMonitoramento carregando={false} statusInfo={{ ...STATUS, etapa: -1, cancelado: true, status: 'Cancelado.' }} />);
    expect(screen.getAllByRole('status')[0].className).not.toContain('text-rose-300');
  });

  it('resume a curadoria: blocos avaliados, aviso e link do relatório', () => {
    renderizar(<PainelMonitoramento carregando={false} statusInfo={{
      ...STATUS, progresso_pct: 100, relatorio_curadoria: 'relatorios/curadoria_123.json',
      resumo_curadoria: { mensagem: 'Alguns blocos falharam.', situacao: 'parcial', analisadas: 25, janelas: 27,
        falhas_tentadas: 2, suspensas: 0 },
    }} />);
    expect(screen.getByText('Blocos avaliados: 25/27. Falhas: 2. Suspensos: 0.')).toBeTruthy();
    expect(screen.getByText('Alguns blocos falharam.').className).toContain('text-amber-400');
    expect(screen.getByRole('link', { name: 'Baixar relatório de curadoria' }).getAttribute('href'))
      .toBe('/api/relatorios-curadoria/curadoria_123.json');
  });
});

// ---------------------------------------------------------------- Galeria

const CORTES = [
  '/cortes/corte_20261207_101500_ab12_1.mp4',
  '/cortes/corte_20261207_101500_ab12_2.mp4',
  '/cortes/corte_20261207_101500_ab12_3.mp4',
  '/cortes/corte_20261207_101500_ab12_4.mp4',
];
const DETALHES = {
  [CORTES[0]]: { avaliacao: 'revisar', interesse: 4, clareza: 5, desfecho: 5, motivo: 'Começo lento.' },
  [CORTES[1]]: { avaliacao: 'recomendado', interesse: 9, clareza: 9, desfecho: 8, motivo: 'Jogada decisiva.' },
  [CORTES[2]]: { avaliacao: 'sugestao', motivo: 'Pico de volume.' },
};

// Mesmo comportamento das funções de seleção do App.
function Galeria({ acoes = {}, videos = CORTES }) {
  const [selecionados, setSelecionados] = useState({});
  const [ordenarPorNota, setOrdenarPorNota] = useState(false);
  return <GaleriaCortes statusInfo={{ videos }} detalhesClips={DETALHES}
    ordenarPorNota={ordenarPorNota} setOrdenarPorNota={setOrdenarPorNota} selecionados={selecionados}
    toggleCheckbox={url => setSelecionados(s => ({ ...s, [url]: !s[url] }))}
    marcarVarios={urls => setSelecionados(s => ({ ...s, ...Object.fromEntries(urls.map(u => [u, true])) }))}
    selecionarTodos={() => setSelecionados(Object.fromEntries(videos.map(u => [u, true])))}
    limparSelecao={() => setSelecionados({})}
    exportarSelecionados={acoes.exportar ?? vi.fn()} deletarSelecionados={acoes.excluir ?? vi.fn()} />;
}

const cartoes = () => screen.getAllByRole('checkbox').map(caixa => caixa.closest('.group'));
const titulos = () => cartoes().map(cartao => within(cartao).getByText(/^Corte #\d+$/).textContent);
const contador = () => screen.getByText(/^\d+ de \d+ selecionados$/).textContent;

describe('Pipeline: galeria de cortes', () => {
  it('sem cortes, explica o que fazer', () => {
    renderizar(<Galeria videos={[]} />);
    expect(screen.getByText(/Nenhum corte gerado nesta sessão ainda/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Selecionar todos' }).disabled).toBe(true);
  });

  it('mostra cada corte com a avaliação e a nota da IA', () => {
    renderizar(<Galeria />);
    expect(titulos()).toEqual(['Corte #1', 'Corte #2', 'Corte #3', 'Corte #4']);
    expect(within(cartoes()[1]).getByText('Recomendado')).toBeTruthy();
    expect(within(cartoes()[1]).getByText('Jogada decisiva.')).toBeTruthy();
  });

  it('Ordenar por nota põe a maior nota primeiro e os sem nota no fim', () => {
    renderizar(<Galeria />);
    fireEvent.click(screen.getByRole('button', { name: 'Ordenar por nota' }));
    expect(titulos()).toEqual(['Corte #2', 'Corte #1', 'Corte #3', 'Corte #4']);
    expect(screen.getByRole('button', { name: 'Ordenar por nota' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('Revisar e Editar no card pedem a página certa com aquele corte, sem marcar a seleção', () => {
    const pedidos = [];
    const ouvir = evento => pedidos.push(evento.detail);
    window.addEventListener('clippro:abrir-corte', ouvir);
    try {
      renderizar(<Galeria />);
      const segundo = cartoes()[1];
      const nome = CORTES[1].split('/').pop();
      fireEvent.click(within(segundo).getByRole('button', { name: `Editar corte de ${nome}` }));
      fireEvent.click(within(segundo).getByRole('button', { name: `Revisar corte de ${nome}` }));
      expect(pedidos).toEqual([{ pagina: 'edicao', nome }, { pagina: 'revisao', nome }]);
      expect(contador()).toBe('0 de 4 selecionados');
    } finally { window.removeEventListener('clippro:abrir-corte', ouvir); }
  });

  it('a caixa marca o corte e o contador acompanha', () => {
    renderizar(<Galeria />);
    fireEvent.click(screen.getAllByRole('checkbox')[2]);
    expect(contador()).toBe('1 de 4 selecionados');
    fireEvent.click(screen.getByRole('button', { name: 'Selecionar todos' }));
    expect(contador()).toBe('4 de 4 selecionados');
    expect(screen.getByRole('button', { name: 'Selecionar todos' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Limpar seleção' }));
    expect(contador()).toBe('0 de 4 selecionados');
  });

  it('Ctrl + clique marca um corte; Shift + clique marca o intervalo', () => {
    renderizar(<Galeria />);
    fireEvent.click(cartoes()[0], { ctrlKey: true });
    fireEvent.click(cartoes()[2], { shiftKey: true });
    expect(screen.getAllByRole('checkbox').map(c => c.checked)).toEqual([true, true, true, false]);
    fireEvent.click(cartoes()[1], { ctrlKey: true });
    expect(screen.getAllByRole('checkbox').map(c => c.checked)).toEqual([true, false, true, false]);
  });

  it('depois de limpar a seleção, Shift + clique marca só o corte clicado', () => {
    renderizar(<Galeria />);
    fireEvent.click(cartoes()[0], { ctrlKey: true });
    fireEvent.click(screen.getByRole('button', { name: 'Limpar seleção' }));
    fireEvent.click(cartoes()[3], { shiftKey: true });
    expect(screen.getAllByRole('checkbox').map(c => c.checked)).toEqual([false, false, false, true]);
  });

  it('Exportar e Excluir chamam as ações do app', () => {
    const exportar = vi.fn();
    const excluir = vi.fn();
    renderizar(<Galeria acoes={{ exportar, excluir }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Exportar Selecionados' }));
    fireEvent.click(screen.getByRole('button', { name: /Excluir Selecionados/ }));
    expect(exportar).toHaveBeenCalledTimes(1);
    expect(excluir).toHaveBeenCalledTimes(1);
  });

  it('se a pasta de exportação não abrir, avisa com o motivo', async () => {
    vi.stubGlobal('fetch', fetchFalso());
    const notify = vi.fn();
    renderizar(<Galeria />, { notify });
    fireEvent.click(screen.getByRole('button', { name: 'Abrir pasta' }));
    await waitFor(() => expect(notify).toHaveBeenCalledTimes(1));
    expect(notify.mock.calls[0][0]).toMatch(/^Não foi possível abrir a pasta: /);
  });

  it('no app desktop, Baixar salva pelo Windows e avisa onde ficou', async () => {
    window.pywebview = { api: { salvar_corte: vi.fn(async () => ({ cancelado: false, caminho: 'C:\\Downloads\\corte.mp4' })) } };
    const notify = vi.fn();
    renderizar(<Galeria />, { notify });
    fireEvent.click(within(cartoes()[0]).getByRole('link', { name: /Baixar/ }));
    await waitFor(() => expect(notify).toHaveBeenCalledWith('Vídeo salvo em:\nC:\\Downloads\\corte.mp4', 'Download concluído'));
    expect(window.pywebview.api.salvar_corte).toHaveBeenCalledWith('corte_20261207_101500_ab12_1.mp4');
  });
});
