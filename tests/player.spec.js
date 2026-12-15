const { test, expect } = require('@playwright/test');
const c = require('./comum');

const VIDEO = 'Aula 1 | https://www.youtube.com/watch?v=aaaaaaaaaaa';

// O YouTube não é acessado de verdade: a rota devolve uma página vazia.
async function prepararRotas(page) {
  await page.route('https://www.youtube.com/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }));
}

test('no GitHub Pages, clicar no vídeo abre o player fixo', async ({ page }) => {
  await prepararRotas(page);
  await page.route(c.URL_PAGES, r => r.fulfill({ status: 200, contentType: 'text/html', body: c.htmlDoApp() }));
  await page.goto(c.URL_PAGES);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await c.criarTrilha(page, 'Player');
  await c.adicionarVideos(page, VIDEO);
  await page.locator('a[data-act="abrir"]').click();

  await expect(page.locator('#player')).toBeVisible();
  await expect(page.locator('#playerTitulo')).toHaveText('Aula 1');
  await expect(page.locator('#playerFrame')).toHaveAttribute('src', /youtube\.com\/embed\/aaaaaaaaaaa/);
  await expect(page.locator('#playerAbrir')).toHaveAttribute('href', 'https://www.youtube.com/watch?v=aaaaaaaaaaa');
  // Ao abrir pelo player, o ponto "onde parei" também é atualizado.
  await expect(page.locator('#ondeParei')).toHaveText('Aula 1');
});

test('o botão Fechar esconde o player e para o vídeo', async ({ page }) => {
  await prepararRotas(page);
  await page.route(c.URL_PAGES, r => r.fulfill({ status: 200, contentType: 'text/html', body: c.htmlDoApp() }));
  await page.goto(c.URL_PAGES);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await c.criarTrilha(page, 'Fechar');
  await c.adicionarVideos(page, VIDEO);
  await page.locator('a[data-act="abrir"]').click();
  await page.click('#playerFechar');
  await expect(page.locator('#player')).toBeHidden();
  await expect(page.locator('#playerFrame')).not.toHaveAttribute('src', /.+/);
});

test('Ctrl+clique abre o vídeo em outra aba, sem o player', async ({ page }) => {
  await prepararRotas(page);
  await page.route(c.URL_PAGES, r => r.fulfill({ status: 200, contentType: 'text/html', body: c.htmlDoApp() }));
  await page.goto(c.URL_PAGES);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await c.criarTrilha(page, 'Nova aba');
  await c.adicionarVideos(page, VIDEO);
  await page.locator('a[data-act="abrir"]').click({ modifiers: ['Control'] });
  // Abriu uma segunda aba (o YouTube não carrega aqui, mas a aba é criada).
  await expect.poll(() => page.context().pages().length, { timeout: 5000 }).toBe(2);
  await expect(page.locator('#player')).toBeHidden();
});

test('fora do GitHub Pages o vídeo abre em outra aba (sem player)', async ({ page }) => {
  await prepararRotas(page);
  const outroSite = 'https://exemplo.com/app/';
  await page.route(outroSite, r => r.fulfill({ status: 200, contentType: 'text/html', body: c.htmlDoApp() }));
  await page.goto(outroSite);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  await c.criarTrilha(page, 'Outro site');
  await c.adicionarVideos(page, VIDEO);
  await page.locator('a[data-act="abrir"]').click();
  await expect.poll(() => page.context().pages().length, { timeout: 5000 }).toBe(2);
  await expect(page.locator('#player')).toBeHidden();
});
