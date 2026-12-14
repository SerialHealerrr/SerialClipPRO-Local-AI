// @vitest-environment jsdom
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PainelConfiguracoes } from '../src/components/pipeline/PainelConfiguracoes';
import { CarrosselModos } from '../src/components/pipeline/CarrosselModos';
import { I18nContext } from '../src/i18n/useI18n';
import { DialogContext } from '../src/components/layout/useDialog';
import { traduzir } from '../src/i18n/traduzir';

// Aba Pipeline, painel de Configurações: o que a pessoa faz antes de clicar em Iniciar.
// Testado como ela usa: clicando nos botões e digitando, com o estado real do React.

const t = (chave, variaveis) => traduzir('pt-BR', chave, variaveis);

function Painel({ notify = vi.fn(), iniciar = vi.fn(), carregando = false, inicial = {} }) {
  const [modoInput, setModoInput] = useState(inicial.modoInput ?? 'url');
  const [entrada, setEntrada] = useState(inicial.entrada ?? '');
  const [maxCortes, setMaxCortes] = useState(10);
  const [ignorarInicio, setIgnorarInicio] = useState(inicial.ignorarInicio ?? 0);
  const [modoCuradoria, setModoCuradoria] = useState(inicial.modoCuradoria ?? 'hibrido');
  const [termosJogo, setTermosJogo] = useState('');
  const [idioma, setIdioma] = useState('pt');
  const [foco, setFoco] = useState('');
  const [limiteAmostras, setLimiteAmostras] = useState(40);
  const [trechos, setTrechos] = useState(inicial.trechos ?? []);
  const [aberto, setAberto] = useState(false);
  return (
    <I18nContext.Provider value={{ idioma: 'pt-BR', setIdioma: vi.fn(), t }}>
      <DialogContext.Provider value={{ notify, ask: vi.fn() }}>
        {/* Como no PipelineTab: o carrossel de modos fica acima do card. */}
        <CarrosselModos modoCuradoria={modoCuradoria} setModoCuradoria={setModoCuradoria} carregando={carregando} />
        <PainelConfiguracoes
          modoInput={modoInput} setModoInput={setModoInput} entrada={entrada} setEntrada={setEntrada}
          carregandoPreview={false} maxCortes={maxCortes} setMaxCortes={setMaxCortes}
          ignorarInicio={ignorarInicio} setIgnorarInicio={setIgnorarInicio}
          modoCuradoria={modoCuradoria} setModoCuradoria={setModoCuradoria}
          termosJogo={termosJogo} setTermosJogo={setTermosJogo} idioma={idioma} setIdioma={setIdioma}
          foco={foco} setFoco={setFoco} limiteAmostras={limiteAmostras} setLimiteAmostras={setLimiteAmostras}
          carregando={carregando} iniciar={iniciar} statusInfo={{ cancelando: false }}
          manual={{ trechos, setTrechos, aberto, setAberto }}
        />
      </DialogContext.Provider>
    </I18nContext.Provider>
  );
}

const campoDoLink = () => screen.getByRole('textbox', { name: /Link do vídeo/ });
const botaoPlataforma = (nome) => screen.getByRole('button', { name: nome });

beforeEach(() => {
  window.localStorage.clear();
  // O jsdom não abre <dialog>: o mesmo apoio de test/telas.jsx.
  HTMLDialogElement.prototype.showModal ??= function () { this.open = true; };
  HTMLDialogElement.prototype.close ??= function () { this.open = false; };
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete window.pywebview;
});

describe('Configurações do Pipeline: link e plataforma', () => {
  it('colar um link troca a plataforma sozinho', () => {
    render(<Painel />);
    expect(botaoPlataforma('YouTube').getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(campoDoLink(), { target: { value: 'https://www.twitch.tv/videos/123' } });
    expect(botaoPlataforma('Twitch').getAttribute('aria-pressed')).toBe('true');
    expect(botaoPlataforma('YouTube').getAttribute('aria-pressed')).toBe('false');
    expect(campoDoLink().getAttribute('placeholder')).toBe('https://www.twitch.tv/videos/...');
    // E fica lembrada para a próxima vez que o app abrir.
    expect(window.localStorage.getItem('clippro_pipeline_plataforma')).toBe('twitch');
  });

  it('cada plataforma guarda o próprio link ao trocar de botão', () => {
    render(<Painel />);
    fireEvent.change(campoDoLink(), { target: { value: 'https://www.youtube.com/watch?v=abc' } });
    fireEvent.click(botaoPlataforma('Kick'));
    expect(campoDoLink().value).toBe('');
    expect(campoDoLink().getAttribute('placeholder')).toBe('https://kick.com/canal/videos/...');
    fireEvent.click(botaoPlataforma('YouTube'));
    expect(campoDoLink().value).toBe('https://www.youtube.com/watch?v=abc');
  });

  it('lembra a última plataforma usada', () => {
    window.localStorage.setItem('clippro_pipeline_plataforma', 'kick');
    render(<Painel />);
    expect(botaoPlataforma('Kick').getAttribute('aria-pressed')).toBe('true');
  });

  it('ignora uma plataforma lembrada que não existe mais', () => {
    window.localStorage.setItem('clippro_pipeline_plataforma', 'vimeo');
    render(<Painel />);
    expect(botaoPlataforma('YouTube').getAttribute('aria-pressed')).toBe('true');
  });
});

describe('Configurações do Pipeline: arquivo do computador', () => {
  it('Arquivo e Link guardam cada um a sua entrada', () => {
    render(<Painel />);
    fireEvent.change(campoDoLink(), { target: { value: 'https://kick.com/canal/videos/x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Arquivo' }));
    expect(screen.getByRole('button', { name: /Selecionar vídeo/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Link' }));
    expect(campoDoLink().value).toBe('https://kick.com/canal/videos/x');
  });

  it('o vídeo escolhido no app desktop aparece no painel', async () => {
    window.pywebview = { api: { selecionar_video: vi.fn(async () => ({ caminho: 'C:\\Videos\\live.mp4' })) } };
    render(<Painel inicial={{ modoInput: 'arquivo' }} />);
    fireEvent.click(screen.getByRole('button', { name: /Selecionar vídeo/ }));
    expect(await screen.findByText('C:\\Videos\\live.mp4')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Trocar vídeo/ })).toBeTruthy();
  });

  it('se a seleção falhar, avisa com a frase do erro', async () => {
    window.pywebview = { api: { selecionar_video: vi.fn(async () => { throw new Error('janela fechada'); }) } };
    const notify = vi.fn();
    render(<Painel notify={notify} inicial={{ modoInput: 'arquivo' }} />);
    fireEvent.click(screen.getByRole('button', { name: /Selecionar vídeo/ }));
    await waitFor(() => expect(notify).toHaveBeenCalledWith('Erro ao selecionar vídeo: janela fechada'));
  });
});

describe('Configurações do Pipeline: modo de análise e avançadas', () => {
  it('cada modo mostra só as opções dele', () => {
    render(<Painel />);
    expect(screen.getByText('Análise avançada')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'Aprofundado' }));
    expect(screen.queryByText('Análise avançada')).toBeNull();
    expect(screen.getByText(/Analisa as falas de toda a VOD/)).toBeTruthy();
  });

  it('o carrossel dá a volta: as setas e o teclado trocam o modo, e a dica do card acompanha', () => {
    render(<Painel />);
    const grupo = screen.getByRole('radiogroup', { name: 'Seleção dos cortes' });
    const ativo = () => screen.getAllByRole('radio').find(r => r.getAttribute('aria-checked') === 'true').textContent;
    expect(ativo()).toBe('Híbrido');
    fireEvent.click(screen.getByRole('button', { name: 'Modo anterior' }));
    expect(ativo()).toBe('Meus trechos');
    expect(screen.getByRole('button', { name: 'Marcar trechos' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Modo anterior' }));
    expect(ativo()).toBe('Picos');
    fireEvent.keyDown(grupo, { key: 'ArrowRight' });
    fireEvent.keyDown(grupo, { key: 'ArrowRight' });
    expect(ativo()).toBe('Híbrido');
    fireEvent.click(screen.getByRole('button', { name: 'Próximo modo' }));
    expect(ativo()).toBe('Aprofundado');
    // Só o ativo entra no Tab; os outros ficam a uma seta de distância.
    expect(screen.getAllByRole('radio').filter(r => r.tabIndex === 0)).toHaveLength(1);
  });

  it('a cor do modo vai para o card e o Iniciar; gerando, o carrossel não troca o modo', () => {
    const { rerender } = render(<Painel />);
    const iniciar = screen.getByRole('button', { name: /Iniciar geração/i });
    const cores = () => iniciar.closest('[style]').style.getPropertyValue('--cor');
    expect(cores()).toBe('#e879f9');
    fireEvent.click(screen.getByRole('radio', { name: 'Picos' }));
    expect(cores()).toBe('#a3e635');
    rerender(<Painel carregando />);
    expect(screen.getByRole('button', { name: 'Próximo modo' }).disabled).toBe(true);
    expect(screen.getAllByRole('radio').every(r => r.disabled)).toBe(true);
  });

  it('o título das avançadas resume o que está fora do padrão', () => {
    render(<Painel inicial={{ ignorarInicio: 600 }} />);
    expect(screen.getByText('· Português · abertura 600s')).toBeTruthy();
  });

  it('escolher um ponto de partida preenche o foco, que continua editável', () => {
    render(<Painel />);
    const [, pontoDePartida] = screen.getAllByRole('combobox').filter(el => el.closest('details'));
    fireEvent.change(pontoDePartida, { target: { value: 'fps' } });
    const foco = screen.getByPlaceholderText(t('pipeline.placeholderFoco'));
    expect(foco.value).toBe(t('pipeline.presets.fps.texto'));
    fireEvent.change(foco, { target: { value: 'só as jogadas de clutch' } });
    expect(pontoDePartida.value).toBe('personalizado');
  });
});

describe('Configurações do Pipeline: Eu marco os trechos', () => {
  it('no modo manual, os trechos tomam o lugar do limite de cortes, do foco e da abertura', () => {
    render(<Painel inicial={{ modoCuradoria: 'manual' }} />);
    expect(screen.queryByRole('slider', { name: /Limite de cortes/ })).toBeNull();
    expect(screen.queryByText('O que procurar')).toBeNull();
    expect(screen.getByText('0 trechos prontos')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Marcar trechos' })).toBeTruthy();
  });

  it('adicionar, digitar, arrumar e excluir trechos; o resumo conta só os certos', () => {
    render(<Painel inicial={{ modoCuradoria: 'manual', entrada: 'https://www.twitch.tv/videos/123' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Marcar trechos' }));
    const janela = screen.getByRole('dialog');
    expect(janela.open).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '+ Adicionar trecho' }));
    const inicio = screen.getByRole('textbox', { name: 'Início do trecho 1' });
    const fim = screen.getByRole('textbox', { name: 'Fim do trecho 1' });
    expect([inicio.value, fim.value]).toEqual(['0:00', '0:30']);
    fireEvent.change(inicio, { target: { value: '62:30' } });
    fireEvent.blur(inicio);
    expect(inicio.value).toBe('1:02:30');
    expect(screen.getByText('O fim precisa vir depois do início.')).toBeTruthy();
    expect(screen.getByText(/1 para arrumar/)).toBeTruthy();
    fireEvent.change(fim, { target: { value: '1:03:10' } });
    expect(screen.getByText('40 s')).toBeTruthy();
    // Link da Twitch: abre a VOD no começo do trecho.
    expect(screen.getByRole('link', { name: /Abrir no VOD/ }).getAttribute('href')).toBe('https://www.twitch.tv/videos/123?t=1h2m30s');
    // O próximo começa onde este termina.
    fireEvent.click(screen.getByRole('button', { name: '+ Adicionar trecho' }));
    expect(screen.getByRole('textbox', { name: 'Início do trecho 2' }).value).toBe('1:03:10');
    expect(screen.getByText('2 trechos prontos')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Excluir' })[1]);
    expect(screen.getAllByTestId('trecho-manual')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Pronto' }));
    expect(janela.open).toBe(false);
    expect(screen.getByRole('button', { name: 'Ver e editar os trechos' })).toBeTruthy();
  });

  it('arquivo do computador não tem o link para o VOD', () => {
    render(<Painel inicial={{ modoCuradoria: 'manual', modoInput: 'arquivo', entrada: 'C:/videos/tour.mp4',
      trechos: [{ inicio: '0:10', fim: '0:40' }] }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ver e editar os trechos' }));
    expect(screen.queryByRole('link', { name: /Abrir no VOD/ })).toBeNull();
  });
});

describe('Configurações do Pipeline: Iniciar e Parar', () => {
  it('Iniciar chama a geração; Parar fica desativado enquanto nada roda', () => {
    const iniciar = vi.fn();
    render(<Painel iniciar={iniciar} />);
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar Geração' }));
    expect(iniciar).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Parar Geração/ }).disabled).toBe(true);
  });

  it('durante a execução, Iniciar trava e Parar pede o cancelamento', async () => {
    const fetch = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
    vi.stubGlobal('fetch', fetch);
    render(<Painel carregando />);
    expect(screen.getByRole('button', { name: 'Processando...' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Parar Geração/ }));
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/stop-pipeline', { method: 'POST' }));
  });

  it('se o cancelamento falhar, avisa em vez de ficar calado', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    const notify = vi.fn();
    render(<Painel carregando notify={notify} />);
    fireEvent.click(screen.getByRole('button', { name: /Parar Geração/ }));
    await waitFor(() => expect(notify).toHaveBeenCalledTimes(1));
    expect(notify.mock.calls[0][0]).toMatch(/^Erro ao solicitar cancelamento: /);
  });
});
