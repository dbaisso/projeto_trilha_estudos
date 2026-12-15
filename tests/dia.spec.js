const { test, expect } = require('@playwright/test');
const c = require('./comum');

test.beforeEach(async ({ page }) => { await c.abrirPagina(page); });

test('sem vídeo concluído hoje, avisa e não abre o popup', async ({ page }) => {
  await page.click('#btnConcluirDia');
  await expect(page.locator('#statusDia')).toHaveText('Marque pelo menos um vídeo como concluído hoje para fechar o dia.');
  await expect(page.locator('#popupDia')).toBeHidden();
});

test('com vídeo concluído, o popup mostra a contagem e fecha pelo botão', async ({ page }) => {
  await c.criarTrilha(page, 'Dia');
  await c.adicionarVideos(page, 'Aula A | https://youtu.be/aaaaaaaaaaa\nAula B | https://youtu.be/bbbbbbbbbbb');
  await page.locator('#topicos input[data-act="done"]').first().check();
  await c.voltarParaTrilhas(page);

  await page.click('#btnConcluirDia');
  await expect(page.locator('#popupDia')).toBeVisible();
  await expect(page.locator('#popupTitulo')).toHaveText('Dia concluído!');
  await expect(page.locator('#popupTexto')).toContainText('Você concluiu 1 vídeo(s) hoje');
  await expect(page.locator('#popupLista li')).toHaveCount(1);
  await expect(page.locator('#popupLista li')).toHaveText('Aula A');

  await page.click('#btnFecharPopup');
  await expect(page.locator('#popupDia')).toBeHidden();
});

test('o popup mostra os minutos de foco registrados hoje', async ({ page }) => {
  await c.criarTrilha(page, 'Foco');
  await c.adicionarVideos(page, 'Aula A | https://youtu.be/aaaaaaaaaaa');
  await page.locator('#topicos input[data-act="done"]').first().check();
  // Registra um ciclo de 25 min de foco de hoje diretamente no armazenamento.
  await page.evaluate(() => {
    const d = new Date();
    const hoje = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const s = JSON.parse(localStorage.getItem('trilha-estudo-v1'));
    s.foco = { [hoje]: { min: 25, ciclos: 1 } };
    localStorage.setItem('trilha-estudo-v1', JSON.stringify(s));
  });
  await page.reload();
  await c.voltarParaTrilhas(page);
  await page.click('#btnConcluirDia');
  await expect(page.locator('#popupTexto')).toContainText('e fez 25 min de foco');
});

test('clicar fora da caixa do popup também fecha', async ({ page }) => {
  await c.criarTrilha(page, 'Fora');
  await c.adicionarVideos(page, 'Aula A | https://youtu.be/aaaaaaaaaaa');
  await page.locator('#topicos input[data-act="done"]').first().check();
  await c.voltarParaTrilhas(page);
  await page.click('#btnConcluirDia');
  await expect(page.locator('#popupDia')).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(page.locator('#popupDia')).toBeHidden();
});
