const { test, expect } = require('@playwright/test');
const c = require('./comum');

const REGISTRO_URL = 'http://127.0.0.1:8787/api/registro';

test.beforeEach(async ({ page }) => { await c.abrirPagina(page); });

test('o registro não aparece na página', async ({ page }) => {
  await c.criarTrilha(page, 'Privado');
  await c.irAba(page, 'agenda');
  await expect(page.locator('#detalheLog')).toHaveCount(0);
  await expect(page.locator('#tab-agenda')).not.toContainText('Registro de atividades');
});

test('envia os cliques ao servidor local, com data e hora', async ({ page }) => {
  const recebidos = [];
  await page.route(REGISTRO_URL, async r => {
    recebidos.push(r.request().postDataJSON());
    await r.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, contentType: 'application/json', body: '{"gravadas":1}' });
  });
  await c.criarTrilha(page, 'Enviado');
  await page.waitForTimeout(2500); // o envio espera 2 s depois da última ação
  expect(recebidos.length > 0).toBe(true);
  const linhas = recebidos.flatMap(r => r.linhas);
  expect(linhas.some(l => /btnNova/.test(l))).toBe(true);
  expect(linhas.every(l => /^\d{4}-\d{2}-\d{2}T[\d:.]+Z\t/.test(l))).toBe(true);
});

test('não grava o texto digitado, só o nome do campo', async ({ page }) => {
  const recebidos = [];
  await page.route(REGISTRO_URL, async r => {
    recebidos.push(r.request().postDataJSON());
    await r.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, contentType: 'application/json', body: '{"gravadas":1}' });
  });
  await page.fill('#novaNome', 'SegredoXYZ');
  await page.press('#novaNome', 'Tab');
  await page.waitForTimeout(2500);
  const todas = JSON.stringify(recebidos);
  expect(todas.includes('SegredoXYZ')).toBe(false);
  expect(todas.includes('novaNome')).toBe(true);
});

test('sem servidor, as ações ficam guardadas no navegador', async ({ page }) => {
  await page.route(REGISTRO_URL, r => r.abort());
  await c.criarTrilha(page, 'Offline');
  await page.waitForTimeout(2500);
  const quantidade = await page.evaluate(() => (JSON.parse(localStorage.getItem('trilha-estudo-v1')).log || []).length);
  expect(quantidade > 0).toBe(true);
});
