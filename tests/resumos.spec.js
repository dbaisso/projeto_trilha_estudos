const { test, expect } = require('@playwright/test');
const c = require('./comum');

test.beforeEach(async ({ page }) => {
  await c.abrirPagina(page);
  await c.criarTrilha(page, 'Estudo');
  await c.adicionarVideos(page, '# Tópico\nAula 1 | https://youtu.be/aaaaaaaaaaa');
  await c.irAba(page, 'resumos');
});

test('salva anotações, resumo e palavras-chave do vídeo', async ({ page }) => {
  await page.fill('#fNotas', 'Derivada é a taxa de variação.');
  await page.fill('#fResumo', 'A derivada mede a inclinação da curva.');
  await page.fill('#fChaves', 'derivada, limite, taxa');
  await page.click('#btnSalvarVideo');
  await expect(page.locator('#statusVideo')).toHaveText('Salvo.');

  await page.reload();
  await c.irAba(page, 'resumos');
  await expect(page.locator('#fNotas')).toHaveValue('Derivada é a taxa de variação.');
  await expect(page.locator('#fResumo')).toHaveValue('A derivada mede a inclinação da curva.');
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

test('gerar resumo do dia sem vídeo concluído avisa', async ({ page }) => {
  await page.click('#btnResumoDia');
  await expect(page.locator('#statusDia')).toHaveText('Conclua pelo menos um vídeo hoje para gerar o resumo.');
});

test('o resumo do dia lista os vídeos concluídos hoje', async ({ page }) => {
  await c.irAba(page, 'trilha');
  await c.voltarParaTrilhas(page);
  await c.abrirTrilhaNaLista(page, 'Estudo');
  await page.locator('#topicos input[data-act="done"]').first().check();
  await c.irAba(page, 'resumos');
  await expect(page.locator('#diaLista')).toContainText('Hoje você concluiu 1 vídeo(s): Aula 1.');
  await expect(page.locator('#resumoDia')).toHaveText('Nenhum resumo gerado hoje.');
});

test('sem IA disponível, o resumo do dia mostra mensagem clara', async ({ page }) => {
  await c.irAba(page, 'trilha');
  await c.voltarParaTrilhas(page);
  await c.abrirTrilhaNaLista(page, 'Estudo');
  await page.locator('#topicos input[data-act="done"]').first().check();
  await c.irAba(page, 'resumos');
  await page.click('#btnResumoDia');
  await expect(page.locator('#statusDia')).toContainText('A IA não está disponível');
});

test('gerar resumo com IA sem IA disponível mostra mensagem clara', async ({ page }) => {
  await page.click('#btnIAVideo');
  await expect(page.locator('#statusVideo')).toContainText('A IA não está disponível');
});

test('"Perguntar ao tutor" leva à aba Tutor com a pergunta pronta', async ({ page }) => {
  await page.fill('#fResumo', 'Resumo de teste');
  await page.click('#btnPerguntarTutor');
  await expect(page.locator('#tab-tutor')).toBeVisible();
  await expect(page.locator('#pergunta')).toHaveValue(/Explique o conteúdo do vídeo "Aula 1"[\s\S]*Resumo de teste/);
});

test('"Gerar exercícios" leva à aba Tutor', async ({ page }) => {
  await page.click('#btnExercicios');
  await expect(page.locator('#tab-tutor')).toBeVisible();
});
