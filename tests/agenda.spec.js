const { test, expect } = require('@playwright/test');
const c = require('./comum');

test.beforeEach(async ({ page }) => {
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
});

test('mostra o próximo lembrete no horário salvo', async ({ page }) => {
  await page.fill('#hora', '07:30');
  await page.click('#btnSalvarAgenda');
  await expect(page.locator('#proximo')).toHaveText('Agenda salva.');
  await expect(page.locator('#proximo')).toContainText('às 07:30', { timeout: 5000 });
});

test('sem nenhum dia marcado avisa para escolher um', async ({ page }) => {
  for (const cb of await page.locator('#dias input').all()) await cb.uncheck();
  await page.click('#btnSalvarAgenda');
  await expect(page.locator('#proximo')).toHaveText('Escolha pelo menos um dia.', { timeout: 5000 });
});

test('os dias e o horário escolhidos continuam depois de recarregar', async ({ page }) => {
  await page.fill('#hora', '21:15');
  await page.locator('#dias input').nth(5).check(); // sábado
  await page.locator('#dias input').nth(1).uncheck(); // segunda
  await page.click('#btnSalvarAgenda');
  await page.reload();
  await c.irAba(page, 'agenda');
  await expect(page.locator('#hora')).toHaveValue('21:15');
  await expect(page.locator('#dias input').nth(5)).toBeChecked();
  await expect(page.locator('#dias input').nth(1)).not.toBeChecked();
});
