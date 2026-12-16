const { test, expect } = require('@playwright/test');
const c = require('./comum');

test('troca para inglês e espanhol pelas bandeiras e volta ao português', async ({ page }) => {
  await c.abrirPagina(page);
  await expect(page.locator('nav.tabs')).toContainText('Trilhas');
  await page.click('[data-lang="en"]');
  await expect(page.locator('nav.tabs')).toContainText('Trails');
  await expect(page.locator('nav.tabs')).toContainText('Bibliography');
  await expect(page.locator('[data-lang="en"]')).toHaveAttribute('aria-pressed', 'true');
  await page.click('[data-lang="es"]');
  await expect(page.locator('nav.tabs')).toContainText('Rutas');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es-ES');
  await page.click('[data-lang="pt"]');
  await expect(page.locator('nav.tabs')).toContainText('Trilhas');
});

test('o idioma escolhido continua depois de recarregar a página', async ({ page }) => {
  await c.abrirPagina(page);
  await page.click('[data-lang="en"]');
  await page.reload();
  await expect(page.locator('nav.tabs')).toContainText('Trails');
  await page.click('[data-lang="pt"]');
});

test('as telas geradas pelo app funcionam nos três idiomas sem erro de script', async ({ page }) => {
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await c.abrirPagina(page);
  for (const idioma of ['en', 'es', 'pt']) {
    await page.click(`[data-lang="${idioma}"]`);
    await c.irAba(page, 'trilha');
    await page.fill('#novaNome', 'Teste ' + idioma);
    await page.click('#btnNova');
    await expect(page.locator('#detalhe')).toBeVisible();
    await page.click('[data-act="voltar"]');
    await c.irAba(page, 'foco');
    await c.irAba(page, 'agenda');
    await c.irAba(page, 'tutor');
    await c.irAba(page, 'links');
  }
  expect(erros).toEqual([]);
});

test('o botão de sol alterna entre tema claro e escuro', async ({ page }) => {
  await c.abrirPagina(page);
  await page.click('#btnTema');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#btnTema')).toHaveClass(/girado/);
  await page.click('#btnTema');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('#btnTema')).not.toHaveClass(/girado/);
});
