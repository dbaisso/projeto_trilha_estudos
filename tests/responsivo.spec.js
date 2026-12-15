const { test, expect } = require('@playwright/test');
const c = require('./comum');

const ABAS = ['trilha', 'foco', 'agenda', 'resumos', 'tutor'];

async function semRolagemHorizontal(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
}

test('celular (390 px): nenhuma aba causa rolagem horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await c.abrirPagina(page);
  await c.criarTrilha(page, 'Um nome bem grande para testar a quebra de linha na tela do celular');
  await c.adicionarVideos(page, 'Aula com um título muito, muito longo para caber em uma linha só | https://youtu.be/aaaaaaaaaaa');
  for (const aba of ABAS) {
    await c.irAba(page, aba);
    expect(await semRolagemHorizontal(page), `aba ${aba}`).toBe(true);
  }
});

test('monitor grande (1920 px): a tela de trilhas usa o espaço disponível', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await c.abrirPagina(page);
  await expect(page.locator('#tab-trilha')).toBeVisible();
  expect(await semRolagemHorizontal(page)).toBe(true);
});

test('a barra de abas não mostra barra de rolagem', async ({ page }) => {
  await c.abrirPagina(page);
  const estilo = await page.locator('nav.tabs').evaluate(el => getComputedStyle(el).scrollbarWidth);
  expect(estilo).toBe('none');
});

test('as abas continuam visíveis ao rolar a página (barra fixa)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await c.abrirPagina(page);
  const pos = await page.locator('nav.tabs').evaluate(el => getComputedStyle(el).position);
  expect(pos).toBe('sticky');
});
