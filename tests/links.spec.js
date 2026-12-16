const { test, expect } = require('@playwright/test');
const c = require('./comum');

test.beforeEach(async ({ page }) => {
  await c.abrirPagina(page);
  await c.irAba(page, 'links');
});

test('a aba Bibliografia fica ao lado de Tutor', async ({ page }) => {
  const abas = await page.locator('nav.tabs button').allTextContents();
  expect(abas.slice(-2)).toEqual(['Tutor', 'Bibliografia']);
});

test('salva um link com categoria e texto sobre ele, agrupado pela categoria', async ({ page }) => {
  await page.fill('#linkUrl', 'https://www.exemplo.com/derivadas');
  await page.fill('#linkCategoria', 'Matemática');
  await page.fill('#linkSobre', 'Artigo com exercícios de derivadas');
  await page.click('#btnSalvarLink');
  await expect(page.locator('#statusLink')).toHaveText('Link salvo.');
  await expect(page.locator('#listaLinks h3')).toContainText('Matemática');
  await expect(page.locator('#listaLinks a')).toHaveAttribute('href', 'https://www.exemplo.com/derivadas');
  await expect(page.locator('#listaLinks')).toContainText('Artigo com exercícios de derivadas');
  // Os campos voltam vazios depois de salvar.
  await expect(page.locator('#linkUrl')).toHaveValue('');
});

test('link sem categoria vai para "Sem categoria"', async ({ page }) => {
  await page.fill('#linkUrl', 'https://www.exemplo.com/solto');
  await page.click('#btnSalvarLink');
  await expect(page.locator('#listaLinks h3')).toContainText('Sem categoria');
});

test('rejeita endereço sem http ou https', async ({ page }) => {
  await page.fill('#linkUrl', 'www.exemplo.com');
  await page.click('#btnSalvarLink');
  await expect(page.locator('#statusLink')).toContainText('http://');
  await expect(page.locator('#statusLink')).toHaveClass(/err/);
  await expect(page.locator('#listaLinks')).toContainText('Nenhum link salvo ainda');
});

test('edita um link já salvo', async ({ page }) => {
  await page.fill('#linkUrl', 'https://www.exemplo.com/a');
  await page.fill('#linkCategoria', 'Matemática');
  await page.click('#btnSalvarLink');
  await page.click('[data-act="editar-link"]');
  await expect(page.locator('#linkCategoria')).toHaveValue('Matemática');
  await page.fill('#linkCategoria', 'Física');
  await page.click('#btnSalvarLink');
  await expect(page.locator('#statusLink')).toHaveText('Link atualizado.');
  await expect(page.locator('#listaLinks h3').first()).toContainText('Física');
  await expect(page.locator('#listaLinks h3')).toHaveCount(1);
});

test('exclui um link com confirmação em dois cliques', async ({ page }) => {
  await page.fill('#linkUrl', 'https://www.exemplo.com/a');
  await page.click('#btnSalvarLink');
  await page.click('[data-act="excluir-link"]');
  await expect(page.locator('[data-act="excluir-link"]')).toHaveText('Clique de novo para excluir');
  await page.click('[data-act="excluir-link"]');
  await expect(page.locator('#listaLinks')).toContainText('Nenhum link salvo ainda');
});

test('filtra a lista pela categoria', async ({ page }) => {
  await page.fill('#linkUrl', 'https://www.exemplo.com/m');
  await page.fill('#linkCategoria', 'Matemática');
  await page.click('#btnSalvarLink');
  await page.fill('#linkUrl', 'https://www.exemplo.com/f');
  await page.fill('#linkCategoria', 'Física');
  await page.click('#btnSalvarLink');
  await page.selectOption('#filtroCategoria', 'Física');
  await expect(page.locator('#listaLinks a')).toHaveCount(1);
  await expect(page.locator('#listaLinks')).toContainText('exemplo.com/f');
});

test('os links continuam depois de recarregar a página', async ({ page }) => {
  await page.fill('#linkUrl', 'https://www.exemplo.com/persistente');
  await page.fill('#linkCategoria', 'Referências');
  await page.click('#btnSalvarLink');
  await page.reload();
  await c.irAba(page, 'links');
  await expect(page.locator('#listaLinks a')).toHaveAttribute('href', 'https://www.exemplo.com/persistente');
  await expect(page.locator('#filtroCategoria')).toContainText('Referências');
});
