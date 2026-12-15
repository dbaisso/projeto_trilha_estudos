// Funções auxiliares compartilhadas pelos testes. Este arquivo não é um teste (não termina em .spec.js).
const path = require('path');
const fs = require('fs');
const { expect } = require('@playwright/test');

const INDEX = path.resolve(__dirname, '..', 'index.html');
const URL_LOCAL = 'file://' + INDEX;
const URL_PAGES = 'https://dbaisso.github.io/projeto_trilha_estudos/';

// Abre a página com o armazenamento limpo.
async function abrirPagina(page) {
  // Fontes do Google não são necessárias para os testes: bloqueia para o teste não depender da rede.
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.goto(URL_LOCAL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
}

// Grava um estado inicial no localStorage e recarrega.
async function gravarEstado(page, estado) {
  await page.evaluate(e => localStorage.setItem('trilha-estudo-v1', JSON.stringify(e)), estado);
  await page.reload();
}

async function irAba(page, nome) {
  await page.click(`nav.tabs button[data-tab="${nome}"]`);
  await expect(page.locator(`#tab-${nome}`)).toBeVisible();
}

async function criarTrilha(page, nome) {
  await page.fill('#novaNome', nome);
  await page.click('#btnNova');
  await expect(page.locator('#detalhe')).toBeVisible();
}

async function adicionarVideos(page, texto) {
  // Só abre o bloco se ele estiver fechado (clicar de novo fecharia).
  if (!(await page.locator('#montar').evaluate(el => el.open))) await page.click('#montar > summary');
  await page.fill('#entrada', texto);
  await page.click('#btnAdicionar');
}

async function voltarParaTrilhas(page) {
  await page.click('[data-act="voltar"]');
  await expect(page.locator('#lista')).toBeVisible();
}

async function abrirTrilhaNaLista(page, nome) {
  const card = page.locator('.trilha-card', { hasText: nome });
  await card.locator('[data-abrir]').click();
  await expect(page.locator('#detalheNome')).toHaveText(nome);
}

// Lê o HTML do app para servir em outro endereço (por exemplo, o do GitHub Pages).
function htmlDoApp() {
  return fs.readFileSync(INDEX, 'utf8');
}

module.exports = {
  INDEX, URL_LOCAL, URL_PAGES, abrirPagina, gravarEstado, irAba, criarTrilha,
  adicionarVideos, voltarParaTrilhas, abrirTrilhaNaLista, htmlDoApp,
};
