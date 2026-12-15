const { test, expect } = require('@playwright/test');
const path = require('path');

const url = 'file://' + path.resolve(__dirname, '..', 'index.html');

test.beforeEach(async ({ page }) => {
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('cria uma trilha e abre a tela dela', async ({ page }) => {
  await page.fill('#novaNome', 'Cálculo I');
  await page.click('#btnNova');
  await expect(page.locator('#detalhe')).toBeVisible();
  await expect(page.locator('#detalheNome')).toHaveText('Cálculo I');
});

test('adiciona vídeos e calcula o progresso da trilha', async ({ page }) => {
  await page.fill('#novaNome', 'Teste');
  await page.click('#btnNova');
  await page.click('#montar > summary');
  await page.fill('#entrada', '# Tópico A\nAula 1 | https://www.youtube.com/watch?v=aaa\nAula 2 | https://youtu.be/bbb');
  await page.click('#btnAdicionar');
  await expect(page.locator('#topicos li')).toHaveCount(2);
  await page.locator('#topicos input[data-act="done"]').first().check();
  await expect(page.locator('#ringBox')).toHaveAttribute('aria-label', /50%/);
});

test('ignora linhas sem link válido', async ({ page }) => {
  await page.fill('#novaNome', 'Vazia');
  await page.click('#btnNova');
  await page.click('#montar > summary');
  await page.fill('#entrada', 'texto sem link\nftp://exemplo.com/arquivo');
  await page.click('#btnAdicionar');
  await expect(page.locator('#statusTrilha')).toHaveClass(/err/);
});

test('troca de aba mostra só a seção escolhida', async ({ page }) => {
  await page.click('nav.tabs button[data-tab="foco"]');
  await expect(page.locator('#tab-foco')).toBeVisible();
  await expect(page.locator('#tab-trilha')).toBeHidden();
  await page.click('nav.tabs button[data-tab="agenda"]');
  await expect(page.locator('#tab-agenda')).toBeVisible();
  await expect(page.locator('#tab-foco')).toBeHidden();
});

test('cronômetro muda a duração conforme a técnica', async ({ page }) => {
  await page.click('nav.tabs button[data-tab="foco"]');
  await expect(page.locator('#focoTempo')).toHaveText('25:00');
  await page.selectOption('#focoModo', '50-10');
  await expect(page.locator('#focoTempo')).toHaveText('50:00');
});

test('mantém as trilhas depois de recarregar a página', async ({ page }) => {
  await page.fill('#novaNome', 'Inglês');
  await page.click('#btnNova');
  await page.reload();
  await page.click('[data-act="voltar"]');
  await expect(page.locator('.trilha-card h3')).toHaveText(['Inglês']);
});
