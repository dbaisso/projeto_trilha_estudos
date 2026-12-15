const { test, expect } = require('@playwright/test');
const c = require('./comum');

test.beforeEach(async ({ page }) => { await c.abrirPagina(page); await c.irAba(page, 'foco'); });

test('começa em 25:00 na técnica Pomodoro', async ({ page }) => {
  await expect(page.locator('#focoTempo')).toHaveText('25:00');
  await expect(page.locator('#focoFase')).toHaveText('Foco');
  await expect(page.locator('#focoBtn')).toHaveText('Iniciar');
});

test('cada técnica muda a duração do bloco de foco', async ({ page }) => {
  const casos = [['50-10', '50:00'], ['ultradiano', '90:00'], ['rapido', '15:00'], ['pomodoro', '25:00']];
  for (const [modo, tempo] of casos) {
    await page.selectOption('#focoModo', modo);
    await expect(page.locator('#focoTempo')).toHaveText(tempo);
  }
  await expect(page.locator('#focoCustom')).toBeHidden();
});

test('a técnica personalizada aceita tempos próprios', async ({ page }) => {
  await page.selectOption('#focoModo', 'custom');
  await expect(page.locator('#focoCustom')).toBeVisible();
  await page.locator('#focoTrab').fill('40');
  await page.locator('#focoTrab').dispatchEvent('change');
  await page.locator('#focoPausa').fill('8');
  await page.locator('#focoPausa').dispatchEvent('change');
  await expect(page.locator('#focoTempo')).toHaveText('40:00');
  await expect(page.locator('#focoPausa')).toHaveValue('8');
});

test('iniciar e pausar alternam o botão', async ({ page }) => {
  await page.click('#focoBtn');
  await expect(page.locator('#focoBtn')).toHaveText('Pausar');
  await page.click('#focoBtn');
  await expect(page.locator('#focoBtn')).toHaveText('Iniciar');
});

test('reiniciar volta ao começo do ciclo', async ({ page }) => {
  await page.click('#focoBtn');
  await page.click('#focoReset');
  await expect(page.locator('#focoTempo')).toHaveText('25:00');
  await expect(page.locator('#focoBtn')).toHaveText('Iniciar');
  await expect(page.locator('#focoFase')).toHaveText('Foco');
});

test('pular o bloco não conta como ciclo de foco', async ({ page }) => {
  await page.click('#focoPular');
  await expect(page.locator('#focoFase')).toHaveText('Pausa');
  await expect(page.locator('#focoCiclos')).toHaveText('0 ciclo(s) concluído(s) nesta sessão');
  await expect(page.locator('#focoHoje')).toHaveText('Hoje: nenhum ciclo de foco concluído ainda.');
});
