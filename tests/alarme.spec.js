const { test, expect } = require('@playwright/test');
const c = require('./comum');

// Relógio falso: permite avançar o tempo e disparar o lembrete sem esperar.
const HORA_FIXA = new Date(2026, 11, 15, 10, 0, 0); // terça-feira

// Cria um compromisso às 10:00 com "Avisar no horário" (o único aviso automático que sobrou).
async function compromissoAs10(page, nome = 'Reunião de grupo') {
  await page.click('#btnNovoCompromisso');
  await page.fill('#compNome', nome);
  await page.fill('#compInicio', '10:00');
  await page.fill('#compFim', '11:00');
  await page.check('#compAviso');
  await page.click('#btnSalvarComp');
}

test('o botão de testar som não gera erro na página', async ({ page }) => {
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await page.click('#btnNovoCompromisso');
  await page.click('#btnTestarSom');
  expect(erros).toEqual([]);
});

test('no horário marcado mostra o aviso, pisca o título e fecha com Ok', async ({ page }) => {
  await page.clock.install({ time: HORA_FIXA });
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await compromissoAs10(page);

  await page.clock.runFor(20_000); // o verificador roda a cada 20 s
  await expect(page.locator('.postit-topo')).toContainText('Hora de estudar');
  await expect(page.locator('.postit-corpo')).toContainText('Reunião de grupo');

  await page.clock.runFor(1_000);
  await expect.poll(() => page.title()).toBe('Hora de estudar');

  await page.click('.postit [data-acao="fechar"]');
  await expect(page.locator('.postit')).toHaveCount(0);
});

test('o aviso não se repete dentro do mesmo minuto', async ({ page }) => {
  await page.clock.install({ time: HORA_FIXA });
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await compromissoAs10(page);

  await page.clock.runFor(20_000);
  await page.clock.runFor(20_000);
  await expect(page.locator('.postit')).toHaveCount(1);
});

test('o lembrete sem horário não aparece sozinho na tela', async ({ page }) => {
  await page.clock.install({ time: HORA_FIXA });
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await page.fill('#textoLembrete', 'Só aparece se eu mostrar');
  await page.click('#btnSalvarLembrete');
  await page.clock.runFor(60 * 60 * 1000);
  await expect(page.locator('.postit')).toHaveCount(0);
});

test('o cronômetro de foco registra o ciclo quando termina sozinho', async ({ page }) => {
  await page.clock.install({ time: HORA_FIXA });
  await c.abrirPagina(page);
  await c.irAba(page, 'foco');
  await page.click('#focoBtn');
  await page.clock.runFor(25 * 60 * 1000 + 2_000);
  await expect(page.locator('#focoAviso')).toHaveText('Foco concluído. Pausa começando.');
  await expect(page.locator('#focoFase')).toHaveText('Pausa');
  await expect(page.locator('#focoCiclos')).toHaveText('1 ciclo(s) concluído(s) nesta sessão');
  await expect(page.locator('#focoHoje')).toHaveText('Hoje: 25 min de foco em 1 ciclo(s).');
});

test('compromisso com aviso dispara o lembrete no horário dele', async ({ page }) => {
  await page.clock.install({ time: HORA_FIXA });
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await page.click('#btnNovoCompromisso');
  await page.fill('#compNome', 'Reunião de grupo');
  await page.fill('#compInicio', '10:00');
  await page.fill('#compFim', '11:00');
  await page.check('#compAviso');
  await page.click('#btnSalvarComp');
  await page.clock.runFor(20_000);
  await expect(page.locator('.postit-corpo')).toContainText('Reunião de grupo');
});

test('o post-it continua na tela quando a pessoa muda de aba', async ({ page }) => {
  await page.clock.install({ time: HORA_FIXA });
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await compromissoAs10(page);
  await page.clock.runFor(20_000);
  await c.irAba(page, 'foco');
  await expect(page.locator('.postit')).toBeVisible();
  await c.irAba(page, 'tutor');
  await expect(page.locator('.postit')).toBeVisible();
});

test('o post-it pode ser arrastado pelo cabeçalho', async ({ page }) => {
  await page.clock.install({ time: HORA_FIXA });
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await compromissoAs10(page);
  await page.clock.runFor(20_000);
  const topo = page.locator('.postit-topo');
  const antes = await page.locator('.postit').boundingBox();
  const caixa = await topo.boundingBox();
  const x = caixa.x + 30, y = caixa.y + 10;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 120, y + 60, { steps: 6 });
  await page.mouse.up();
  const depois = await page.locator('.postit').boundingBox();
  expect(depois.x < antes.x - 60).toBe(true);
  expect(depois.y > antes.y + 30).toBe(true);
});

test('Adiar 10 min faz o post-it voltar depois', async ({ page }) => {
  await page.clock.install({ time: HORA_FIXA });
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await compromissoAs10(page);
  await page.clock.runFor(20_000);
  await page.click('.postit [data-acao="adiar"]');
  await expect(page.locator('.postit')).toHaveCount(0);
  await page.clock.runFor(10 * 60 * 1000 + 1_000);
  await expect(page.locator('.postit')).toHaveCount(1);
});


test('o texto do compromisso aparece no post-it no horário dele', async ({ page }) => {
  await page.clock.install({ time: HORA_FIXA });
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await compromissoAs10(page, 'Revisar integrais');
  await page.clock.runFor(20_000);
  await expect(page.locator('.postit-corpo')).toContainText('Revisar integrais');
});

test('Mostrar post-it agora exibe o post-it com o texto do lembrete', async ({ page }) => {
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await page.fill('#textoLembrete', 'Estudar física');
  await page.click('#btnSalvarLembrete');
  await page.click('#btnMostrarPostit');
  await expect(page.locator('.postit')).toHaveCount(1);
  await expect(page.locator('.postit-corpo')).toHaveText('Estudar física');
});

test('o post-it pode ser arrastado pelo texto, segurando o mouse', async ({ page }) => {
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await page.click('#btnMostrarPostit');
  const antes = await page.locator('.postit').boundingBox();
  const corpo = await page.locator('.postit-corpo').boundingBox();
  const x = corpo.x + 20, y = corpo.y + 10;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 150, y + 200, { steps: 8 });
  await page.mouse.up();
  const depois = await page.locator('.postit').boundingBox();
  expect(depois.x < antes.x - 100).toBe(true);
  expect(depois.y > antes.y + 150).toBe(true);
});

test('o post-it não toca som, nem no horário nem no botão de mostrar', async ({ page }) => {
  // Conta os osciladores criados (cada toque de alarme cria três).
  await page.addInitScript(() => {
    window.__sons = 0;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    window.AudioContext = function () {
      const ctx = new AC();
      const criar = ctx.createOscillator.bind(ctx);
      ctx.createOscillator = () => { window.__sons++; return criar(); };
      return ctx;
    };
  });
  await page.clock.install({ time: HORA_FIXA });
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await compromissoAs10(page, 'Sem som');
  await page.fill('#textoLembrete', 'Sem som');
  await page.click('#btnSalvarLembrete');
  await page.click('#btnMostrarPostit');
  await page.clock.runFor(20_000);
  await expect(page.locator('.postit')).toHaveCount(2);
  expect(await page.evaluate(() => window.__sons)).toBe(0);
});

test('minimizar recolhe o post-it e expandir devolve o texto', async ({ page }) => {
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await page.click('#btnMostrarPostit');
  await page.click('.postit [data-acao="minimizar"]');
  await expect(page.locator('.postit')).toHaveClass(/mini/);
  await expect(page.locator('.postit-corpo')).toBeHidden();
  await page.click('.postit [data-acao="minimizar"]');
  await expect(page.locator('.postit')).not.toHaveClass(/mini/);
  await expect(page.locator('.postit-corpo')).toBeVisible();
});

test('fechar remove o post-it sem apagar o lembrete', async ({ page }) => {
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await page.fill('#textoLembrete', 'Manter este texto');
  await page.click('#btnSalvarLembrete');
  await page.click('#btnMostrarPostit');
  await page.click('.postit [data-acao="fechar"]');
  await expect(page.locator('.postit')).toHaveCount(0);
  await page.reload();
  await c.irAba(page, 'agenda');
  await expect(page.locator('#textoLembrete')).toHaveValue('Manter este texto');
});

test('excluir pede confirmação e apaga o texto do lembrete', async ({ page }) => {
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
  await page.fill('#textoLembrete', 'Apagar este texto');
  await page.click('#btnSalvarLembrete');
  await page.click('#btnMostrarPostit');
  await page.click('.postit [data-acao="excluir"]');
  await expect(page.locator('.postit [data-acao="excluir"]')).toHaveText('Confirmar exclusão');
  await page.click('.postit [data-acao="excluir"]');
  await expect(page.locator('.postit')).toHaveCount(0);
  await page.reload();
  await c.irAba(page, 'agenda');
  await expect(page.locator('#textoLembrete')).toHaveValue('');
});

