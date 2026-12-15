const { test, expect } = require('@playwright/test');
const c = require('./comum');

test.beforeEach(async ({ page }) => {
  await c.abrirPagina(page);
  await c.criarTrilha(page, 'Estudo');
  await c.adicionarVideos(page, '# Tópico\nAula 1 | https://youtu.be/aaaaaaaaaaa');
  await c.irAba(page, 'resumos');
});

test('a aba se chama Anotações e não tem campo de resumo', async ({ page }) => {
  await expect(page.locator('nav.tabs button[data-tab="resumos"]')).toHaveText('Anotações');
  await expect(page.locator('#fResumo')).toHaveCount(0);
  await expect(page.locator('#btnIAVideo')).toHaveCount(0);
});

test('salva anotações e palavras-chave do vídeo', async ({ page }) => {
  await page.fill('#fNotas', 'Derivada é a taxa de variação.');
  await page.fill('#fChaves', 'derivada, limite, taxa');
  await page.click('#btnSalvarVideo');
  await expect(page.locator('#statusVideo')).toHaveText('Salvo.');

  await page.reload();
  await c.irAba(page, 'resumos');
  await expect(page.locator('#fNotas')).toHaveValue('Derivada é a taxa de variação.');
  await expect(page.locator('#fChaves')).toHaveValue('derivada, limite, taxa');
});

test('o seletor agrupa os vídeos por trilha', async ({ page }) => {
  await c.irAba(page, 'trilha');
  await c.voltarParaTrilhas(page);
  await c.criarTrilha(page, 'Segunda');
  await c.adicionarVideos(page, 'Aula X | https://youtu.be/bbbbbbbbbbb');
  await c.irAba(page, 'resumos');
  await expect(page.locator('#selVideo optgroup')).toHaveCount(2);
  await expect(page.locator('#selVideo option')).toHaveCount(2);
});

test('"Perguntar ao tutor" leva à aba Tutor com as anotações na pergunta', async ({ page }) => {
  await page.fill('#fNotas', 'Anotação de teste');
  await page.click('#btnPerguntarTutor');
  await expect(page.locator('#tab-tutor')).toBeVisible();
  await expect(page.locator('#pergunta')).toHaveValue(/Explique o conteúdo do vídeo "Aula 1"[\s\S]*Anotação de teste/);
});

test('"Gerar exercícios" leva à aba Tutor', async ({ page }) => {
  await page.click('#btnExercicios');
  await expect(page.locator('#tab-tutor')).toBeVisible();
});
