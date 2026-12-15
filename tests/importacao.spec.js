const { test, expect } = require('@playwright/test');
const c = require('./comum');

// O servidor Java (backend/) responde em 127.0.0.1:8787. Aqui ele é simulado pelas rotas do navegador.
const SERVIDOR = 'http://127.0.0.1:8787';
const cabecalhos = { 'Access-Control-Allow-Origin': '*' };

test.beforeEach(async ({ page }) => {
  await c.abrirPagina(page);
  await c.criarTrilha(page, 'Importar');
});

test('importa a playlist do servidor e preenche a lista de vídeos', async ({ page }) => {
  await page.route(`${SERVIDOR}/api/playlist**`, r => r.fulfill({
    status: 200, headers: cabecalhos, contentType: 'application/json',
    body: JSON.stringify({
      titulo: 'Curso de teste',
      videos: [
        { titulo: 'Aula 1', url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa' },
        { titulo: 'Aula 2', url: 'https://www.youtube.com/watch?v=bbbbbbbbbbb' },
      ],
    }),
  }));
  await page.click('#montar > summary');
  await page.fill('#linkPlaylist', 'https://www.youtube.com/playlist?list=PLteste');
  await page.click('#btnImportar');
  await expect(page.locator('#entrada')).toHaveValue(/Aula 1 \| https:\/\/www\.youtube\.com\/watch\?v=aaaaaaaaaaa\nAula 2/);
  await expect(page.locator('#statusImport')).toContainText('2 vídeo(s) de "Curso de teste" carregados');
});

test('sem link de playlist, avisa antes de chamar o servidor', async ({ page }) => {
  await page.click('#montar > summary');
  await page.click('#btnImportar');
  await expect(page.locator('#statusImport')).toHaveText('Cole o link da playlist.');
});

test('com o servidor desligado, explica como ligá-lo', async ({ page }) => {
  await page.route(`${SERVIDOR}/api/playlist**`, r => r.abort());
  await page.click('#montar > summary');
  await page.fill('#linkPlaylist', 'https://www.youtube.com/playlist?list=PLteste');
  await page.click('#btnImportar');
  await expect(page.locator('#statusImport')).toContainText('Rode o servidor');
  await expect(page.locator('#statusImport')).toHaveClass(/err/);
});

test('erro do servidor (ex.: link inválido) aparece na tela', async ({ page }) => {
  await page.route(`${SERVIDOR}/api/playlist**`, r => r.fulfill({
    status: 400, headers: cabecalhos, contentType: 'application/json',
    body: JSON.stringify({ erro: "Falta o parâmetro 'url'." }),
  }));
  await page.click('#montar > summary');
  await page.fill('#linkPlaylist', 'https://www.youtube.com/playlist?list=PLteste');
  await page.click('#btnImportar');
  await expect(page.locator('#statusImport')).toContainText("Falta o parâmetro 'url'.");
});

test('buscar transcrição acrescenta o texto às anotações do vídeo', async ({ page }) => {
  await page.route(`${SERVIDOR}/api/transcricao**`, r => r.fulfill({
    status: 200, headers: cabecalhos, contentType: 'application/json',
    body: JSON.stringify({ texto: 'Olá, nesta aula vemos limites.' }),
  }));
  await c.adicionarVideos(page, 'Aula | https://youtu.be/aaaaaaaaaaa');
  await c.irAba(page, 'resumos');
  await page.click('#btnTranscricao');
  await expect(page.locator('#fNotas')).toHaveValue(/Transcrição:\nOlá, nesta aula vemos limites\./);
});

test('transcrição de link sem ID de vídeo avisa', async ({ page }) => {
  await c.adicionarVideos(page, 'Página | https://exemplo.com/aula');
  await c.irAba(page, 'resumos');
  await page.click('#btnTranscricao');
  await expect(page.locator('#statusVideo')).toHaveText('Não encontrei o ID do vídeo no link.');
});
