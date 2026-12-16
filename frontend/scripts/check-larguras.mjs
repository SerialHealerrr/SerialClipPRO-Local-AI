// Confere, num navegador de verdade (Edge), que nenhum botão ou campo fica cortado em telas menores.
// O Vitest roda num navegador simulado que não calcula tamanhos: foi assim que o botão Link sumiu em
// 1366 px na 3.4.0 sem nenhum teste perceber.
// Confere também, em tela larga, que abrir uma seção do card do Pipeline não estica o Modo Estúdio e que
// a Galeria abre espaço ao lado dele.
//
// Precisa do app rodando com o build do frontend (o backend serve o frontend/dist):
//   CLIPPRO_DATA_DIR=<pasta vazia> python -m uvicorn main:app --port 8765
//   npm run check:larguras            (outra porta: CLIPPRO_URL=http://127.0.0.1:8799;
//                                      outras larguras: CLIPPRO_LARGURAS=1024,1440)
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import pt from '../src/i18n/pt.js';
import en from '../src/i18n/en.js';

// A menor janela que o app aceita vem do próprio desktop.py (min_size), menos as bordas do Windows:
// é o pior caso real. Se o mínimo mudar lá, o teste acompanha. Depois, 1100 (notebook pequeno com
// escala alta), 1280 (Full HD a 150%) e 1366 (notebook 1366x768), onde a 3.4.0 cortou o Link.
const BORDAS_DA_JANELA = 16;
const desktop = readFileSync(new URL('../../desktop.py', import.meta.url), 'utf8');
const minimo = Number(desktop.match(/min_size=\((\d+),/)?.[1]);
if (!minimo) throw new Error('min_size não encontrado no desktop.py');

const URL_APP = process.env.CLIPPRO_URL || 'http://127.0.0.1:8765';
const LARGURAS = process.env.CLIPPRO_LARGURAS
  ? process.env.CLIPPRO_LARGURAS.split(',').map(Number)
  : [minimo - BORDAS_DA_JANELA, 1100, 1280, 1366];
const IDIOMAS = { 'pt-BR': pt, en };
const ABAS = ['pipeline', 'revisao', 'marca', 'social', 'copyright', 'passos', 'comoUsar', 'novidades'];

// Roda dentro da página: lista o que está visível mas cortado na horizontal por um pai que esconde o
// que passa (overflow hidden/clip) ou pela própria janela. Pais com rolagem horizontal são legítimos
// (o usuário alcança rolando). Painéis ocultos de propósito (aria-hidden, inert, sr-only) ficam fora.
function cortados() {
  const problemas = [];
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + 1) problemas.push(`a página rola na horizontal (${doc.scrollWidth} > ${doc.clientWidth} px)`);
  const alvos = document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=switch]');
  for (const el of alvos) {
    if (el.closest('[aria-hidden="true"], [inert], .sr-only')) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 2 || r.height <= 2) continue;
    const estilo = getComputedStyle(el);
    if (estilo.visibility === 'hidden' || estilo.display === 'none') continue;
    const nome = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 50);
    let limite = { left: 0, right: window.innerWidth };
    let rolavel = false;
    for (let pai = el.parentElement; pai && pai !== document.body; pai = pai.parentElement) {
      const ox = getComputedStyle(pai).overflowX;
      if (ox === 'auto' || ox === 'scroll') { rolavel = true; break; }
      if (ox === 'hidden' || ox === 'clip') {
        const p = pai.getBoundingClientRect();
        limite = { left: Math.max(limite.left, p.left), right: Math.min(limite.right, p.right) };
      }
    }
    if (rolavel) continue;
    const fora = Math.max(limite.left - r.left, r.right - limite.right);
    if (fora > 1) problemas.push(`"${nome}" cortado em ${Math.round(fora)} px`);
  }
  return problemas;
}

// Tela larga (a regra do useEstudioHorizontal): os três cards ficam lado a lado.
const TELA_LARGA = 1280;
const MODOS = ['hibrido', 'contexto', 'picos', 'manual'];

function cards() {
  const caixa = nome => {
    const r = document.querySelector(`[data-card="${nome}"]`).getBoundingClientRect();
    return { topo: r.top, base: r.bottom, esquerda: r.left, direita: r.right, altura: r.height };
  };
  return { pipeline: caixa('pipeline'), estudio: caixa('estudio'), galeria: caixa('galeria') };
}

// Com as seções fechadas, Pipeline e Estúdio têm a mesma altura e a Galeria ocupa a largura toda, embaixo.
// Abertas, o Estúdio não muda e a Galeria fica à direita do Pipeline, logo abaixo do Estúdio.
async function conferirAlturas(pagina, textos) {
  const problemas = [];
  const alternar = async () => {
    const secoes = pagina.locator('[data-card="pipeline"] summary');
    for (let i = 0; i < await secoes.count(); i += 1) await secoes.nth(i).click();
    await pagina.waitForTimeout(200);
  };
  for (const modo of MODOS) {
    const nome = textos.pipeline.modosCurtos[modo];
    // O carrossel gira: o modo pode estar fora da vista, então o clique vai direto no elemento.
    await pagina.getByRole('radio', { name: nome, exact: true }).first().evaluate(botao => botao.click());
    await pagina.waitForTimeout(400);
    const antes = await pagina.evaluate(cards);
    if (Math.abs(antes.estudio.altura - antes.pipeline.altura) > 1) problemas.push(`${nome}: fechado, o Estúdio (${antes.estudio.altura}) e o Pipeline (${antes.pipeline.altura}) têm alturas diferentes`);
    if (antes.galeria.topo < antes.pipeline.base) problemas.push(`${nome}: fechado, a Galeria não está embaixo do Pipeline`);
    await alternar();
    const aberto = await pagina.evaluate(cards);
    if (aberto.pipeline.altura <= antes.pipeline.altura) problemas.push(`${nome}: as seções não abriram`);
    if (Math.abs(aberto.estudio.altura - antes.estudio.altura) > 1) problemas.push(`${nome}: o Estúdio mudou de ${antes.estudio.altura} para ${aberto.estudio.altura} px ao abrir as seções`);
    if (aberto.galeria.esquerda < aberto.pipeline.direita) problemas.push(`${nome}: aberto, a Galeria não está ao lado do Pipeline`);
    if (aberto.galeria.topo < aberto.estudio.base || aberto.galeria.topo > aberto.estudio.base + 40) problemas.push(`${nome}: aberto, a Galeria não está logo abaixo do Estúdio`);
    for (const problema of await pagina.evaluate(cortados)) problemas.push(`${nome}, seções abertas: ${problema}`);
    await alternar();
    const depois = await pagina.evaluate(cards);
    if (Math.abs(depois.pipeline.altura - antes.pipeline.altura) > 1 || depois.galeria.topo < depois.pipeline.base) problemas.push(`${nome}: fechar as seções não voltou ao layout de antes`);
  }
  return problemas;
}

const navegador = await chromium.launch({ channel: 'msedge', headless: true });
const falhas = [];
let conferidas = 0;
try {
  for (const [idioma, textos] of Object.entries(IDIOMAS)) {
    for (const largura of LARGURAS) {
        const contexto = await navegador.newContext({ viewport: { width: largura, height: 768 } });
        await contexto.addInitScript(() => {
          localStorage.setItem('clippro_apoio_github', '1'); // sem o convite de apoio por cima da tela
          // As abas conferem o painel completo (o padrão); o passo ① das etapas é conferido no fim (pipelineEtapas).
        });
        const pagina = await contexto.newPage();
        pagina.on('pageerror', erro => falhas.push(`${idioma} ${largura}px: erro na página: ${erro.message}`));
        await pagina.goto(URL_APP, { waitUntil: 'networkidle' });
        // O idioma da interface fica no backend: troca pelo seletor PT/EN, como o usuário faria.
        const seletor = pagina.locator(`button[lang="${idioma}"]`).first();
        await seletor.click();
        await pagina.waitForFunction(id => document.querySelector(`button[lang="${id}"]`)?.getAttribute('aria-pressed') === 'true', idioma);
        for (const aba of ABAS) {
          const rotulo = textos.compacto.itens[aba] || textos.abas[aba];
          await pagina.locator('nav').first().getByRole('button', { name: rotulo, exact: true }).first().click();
          await pagina.waitForTimeout(400); // transições de abrir e fechar painéis
          for (const problema of await pagina.evaluate(cortados)) falhas.push(`${idioma} ${largura}px ${aba}: ${problema}`);
          conferidas += 1;
        }
        await pagina.locator('nav').first().getByRole('button', { name: textos.compacto.itens.pipeline, exact: true }).first().click();
        if (largura >= TELA_LARGA) {
          for (const problema of await conferirAlturas(pagina, textos)) falhas.push(`${idioma} ${largura}px pipeline: ${problema}`);
          conferidas += 1;
        }
        await pagina.getByRole('button', { name: textos.pipeline.etapas.verEtapas, exact: true }).click();
        await pagina.waitForTimeout(400);
        for (const problema of await pagina.evaluate(cortados)) falhas.push(`${idioma} ${largura}px pipelineEtapas: ${problema}`);
        conferidas += 1;
        await contexto.close();
    }
  }
} finally {
  await navegador.close();
}

if (falhas.length) {
  console.error(falhas.join('\n'));
  process.exit(1);
}
console.log(`larguras ok: ${conferidas} telas (${LARGURAS.join(', ')} px; PT e EN), nada cortado.`);
