const { test, expect } = require('@playwright/test');
const c = require('./comum');

test.beforeEach(async ({ page }) => { await c.abrirPagina(page); });

test('registra cliques com data e hora', async ({ page }) => {
  await c.criarTrilha(page, 'Registro');
  await c.irAba(page, 'agenda');
  await expect(page.locator('#logLista')).toContainText('btnNova');
  await expect(page.locator('#logLista li').first()).toContainText(/\d{2}\/\d{2}\/\d{4}/);
});

test('registra mudanças de campos sem gravar o texto digitado', async ({ page }) => {
  await c.irAba(page, 'agenda');
  await page.fill('#hora', '08:15');
  await page.locator('#dias input').nth(2).uncheck();
  await expect(page.locator('#logLista')).toContainText('mudança · hora');
  await expect(page.locator('#logLista')).toContainText('(desmarcado)');
  await expect(page.locator('#logLista')).not.toContainText('08:15');
});

test('o registro continua depois de recarregar e pode ser limpo', async ({ page }) => {
  await c.criarTrilha(page, 'Persistente');
  await page.reload();
  await c.irAba(page, 'agenda');
  await expect(page.locator('#logLista')).toContainText('btnNova');
  await page.click('#detalheLog > summary');
  await page.click('#btnLimparLog');
  await expect(page.locator('#contaLog')).toHaveText('0 registro(s)');
});

test('baixar o registro gera um arquivo .txt', async ({ page }) => {
  await c.criarTrilha(page, 'Download');
  await c.irAba(page, 'agenda');
  await page.click('#detalheLog > summary');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#btnBaixarLog'),
  ]);
  expect(download.suggestedFilename()).toBe('registro-trilha-estudo.txt');
});
