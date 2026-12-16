const { test, expect } = require('@playwright/test');
const fs = require('fs');
const c = require('./comum');

// Monta um conjunto de dados (trilha, vídeo, link e compromisso) para exportar.
async function preparar(page) {
  await c.abrirPagina(page);
  await c.criarTrilha(page, 'Cálculo');
  await c.adicionarVideos(page, '# Limites\nAula 1: intro | https://youtu.be/abc123');
  await c.voltarParaTrilhas(page);
  await c.irAba(page, 'links');
  await page.fill('#linkUrl', 'https://exemplo.com/artigo');
  await page.fill('#linkCategoria', 'Estatística');
  await page.fill('#linkSobre', 'Artigo, com vírgula');
  await page.click('#btnSalvarLink');
  await c.irAba(page, 'agenda');
  await page.click('#btnNovoCompromisso');
  await page.fill('#compNome', 'Prova de cálculo');
  await page.fill('#compInicio', '09:00');
  await page.fill('#compFim', '10:00');
  await page.click('#btnSalvarComp');
  await c.irAba(page, 'trilha');
}

async function exportar(page) {
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.click('#btnExportarCsv'),
  ]);
  return fs.readFileSync(await dl.path(), 'utf8');
}

function arquivo(texto) {
  return { name: 'estudo.csv', mimeType: 'text/csv', buffer: Buffer.from(texto, 'utf8') };
}

test('exporta trilhas, vídeos, bibliografia, compromissos e lembrete num CSV', async ({ page }) => {
  await preparar(page);
  const csv = await exportar(page);
  expect(csv.startsWith('﻿')).toBe(true);
  expect(csv).toContain('tipo,trilha,topico,titulo,url');
  expect(csv).toContain('trilha,Cálculo');
  expect(csv).toContain('video,Cálculo,Limites,Aula 1: intro,https://youtu.be/abc123');
  expect(csv).toContain('link,,,,https://exemplo.com/artigo');
  expect(csv).toContain('"Artigo, com vírgula"');
  expect(csv).toContain('compromisso,,,Prova de cálculo');
});

test('importa o CSV exportado em um navegador limpo', async ({ page }) => {
  await preparar(page);
  const csv = await exportar(page);
  await c.abrirPagina(page); // apaga tudo
  await c.irAba(page, 'trilha');
  await page.setInputFiles('#arqCsv', arquivo(csv));
  await expect(page.locator('#modoCsv')).toBeVisible();
  await page.click('#btnSomarCsv');
  await expect(page.locator('#statusCsv')).toContainText('Importado: 1 trilha(s), 1 vídeo(s), 1 link(s), 1 compromisso(s)');
  await expect(page.locator('#cards')).toContainText('Cálculo');
});

test('importar de novo e somar não duplica nada', async ({ page }) => {
  await preparar(page);
  const csv = await exportar(page);
  await page.setInputFiles('#arqCsv', arquivo(csv));
  await page.click('#btnSomarCsv');
  await expect(page.locator('#statusCsv')).toContainText('Importado: 0 trilha(s), 0 vídeo(s), 0 link(s), 0 compromisso(s)');
});

test('substituir tudo pede confirmação em dois cliques', async ({ page }) => {
  await preparar(page);
  const csv = await exportar(page);
  await c.abrirPagina(page);
  await c.irAba(page, 'trilha');
  await page.setInputFiles('#arqCsv', arquivo('tipo,trilha,titulo,url\r\ntrilha,Só esta,,\r\n'));
  await page.click('#btnSubstituirCsv');
  await expect(page.locator('#statusCsv')).toContainText('Arquivo lido');
  await expect(page.locator('#btnSubstituirCsv')).toHaveText('Clique de novo para substituir');
  await page.click('#btnSubstituirCsv');
  await expect(page.locator('#statusCsv')).toContainText('Dados substituídos');
  await expect(page.locator('#cards')).toContainText('Só esta');
  await expect(page.locator('#cards')).not.toContainText('Cálculo');
});

test('campos com vírgula, aspas e quebra de linha são lidos corretamente', async ({ page }) => {
  await c.abrirPagina(page);
  await c.irAba(page, 'trilha');
  const texto = 'tipo,trilha,topico,titulo,url,notas\r\n' +
    'video,"Mat, avançada",Tópico,"Aula ""extra""",https://youtu.be/zzz,"linha 1\nlinha 2"\r\n';
  await page.setInputFiles('#arqCsv', arquivo(texto));
  await page.click('#btnSomarCsv');
  await expect(page.locator('#cards')).toContainText('Mat, avançada');
  await c.abrirTrilhaNaLista(page, 'Mat, avançada');
  await expect(page.locator('#topicos')).toContainText('Aula "extra"');
});

test('arquivo que não é da trilha mostra erro e não importa nada', async ({ page }) => {
  await c.abrirPagina(page);
  await c.irAba(page, 'trilha');
  await page.setInputFiles('#arqCsv', arquivo('a,b\n1,2\n'));
  await expect(page.locator('#statusCsv')).toContainText('não parece ser uma exportação');
  await expect(page.locator('#statusCsv')).toHaveClass(/err/);
  await expect(page.locator('#modoCsv')).toBeHidden();
});
