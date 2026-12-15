const { test, expect } = require('@playwright/test');
const c = require('./comum');

test.beforeEach(async ({ page }) => {
  await c.abrirPagina(page);
  await c.irAba(page, 'tutor');
});

test('envia a pergunta, mostra no chat e avisa que a IA está indisponível', async ({ page }) => {
  await page.fill('#pergunta', 'O que é uma derivada?');
  await page.click('#btnEnviar');
  await expect(page.locator('#chat')).toContainText('O que é uma derivada?');
  await expect(page.locator('#pergunta')).toHaveValue('');
  await expect(page.locator('#statusTutor')).toContainText('A IA não está disponível');
});

test('o histórico do chat fica salvo e pode ser limpo', async ({ page }) => {
  await page.fill('#pergunta', 'Pergunta persistente');
  await page.click('#btnEnviar');
  await page.reload();
  await c.irAba(page, 'tutor');
  await expect(page.locator('#chat')).toContainText('Pergunta persistente');
  await page.click('#btnLimparChat');
  await expect(page.locator('#chat')).not.toContainText('Pergunta persistente');
});

test('pergunta vazia não é enviada', async ({ page }) => {
  await page.fill('#pergunta', '   ');
  await page.click('#btnEnviar');
  await expect(page.locator('#chat .msg')).toHaveCount(0);
});

test('lição com "vídeos concluídos" e nenhum concluído avisa', async ({ page }) => {
  await page.selectOption('#licaoVideos', 'concluidos');
  await page.click('#btnLicao');
  await expect(page.locator('#statusLicao')).toHaveText('Marque pelo menos um vídeo como concluído.');
});

test('lição com "resumos" e nenhum resumo avisa', async ({ page }) => {
  await page.selectOption('#licaoVideos', 'resumos');
  await page.click('#btnLicao');
  await expect(page.locator('#statusLicao')).toContainText('Escreva anotações');
});

test('quantidade de exercícios é limitada entre 10 e 20', async ({ page }) => {
  await c.irAba(page, 'trilha');
  await c.criarTrilha(page, 'Lição');
  await c.adicionarVideos(page, 'Aula | https://youtu.be/aaaaaaaaaaa');
  await page.locator('#topicos input[data-act="done"]').first().check();
  await c.irAba(page, 'tutor');
  await page.fill('#licaoQtd', '99');
  await page.selectOption('#licaoVideos', 'concluidos');
  await page.click('#btnLicao');
  await expect(page.locator('#licaoQtd')).toHaveValue('20');
  // Sem IA na visualização, o pedido falha com mensagem clara.
  await expect(page.locator('#statusLicao')).toContainText('A IA não está disponível');
});
