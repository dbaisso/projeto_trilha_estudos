const { test, expect } = require('@playwright/test');
const c = require('./comum');

test.beforeEach(async ({ page }) => {
  await c.abrirPagina(page);
  await c.irAba(page, 'agenda');
});

test('salvar o lembrete mostra a confirmação', async ({ page }) => {
  await page.fill('#textoLembrete', 'Revisar funções');
  await page.click('#btnSalvarLembrete');
  await expect(page.locator('#proximo')).toContainText('Lembrete salvo', { timeout: 5000 });
});

test('a seção do lembrete não tem horário nem dias da semana', async ({ page }) => {
  const secao = page.locator('#tab-agenda');
  await expect(secao).not.toContainText('Lembrete diário');
  await expect(secao).not.toContainText('Dias da semana');
  await expect(page.locator('#hora')).toHaveCount(0);
  await expect(page.locator('#dias')).toHaveCount(0);
});

{ // agenda em grade
  test('cria um compromisso e ele aparece no horário certo da grade', async ({ page }) => {
    await page.click('#btnNovoCompromisso');
    await page.fill('#compNome', 'Revisar integrais');
    await page.fill('#compInicio', '09:00');
    await page.fill('#compFim', '10:30');
    await page.click('#btnSalvarComp');
    await expect(page.locator('#formCompromisso')).toBeHidden();
    const evento = page.locator('.evento', { hasText: 'Revisar integrais' });
    await expect(evento).toHaveCount(1);
    // 09:00 fica a 9 horas do início da grade, com 56 px por hora.
    await expect(evento).toHaveAttribute('style', /top:\s*504px/);
    await expect(evento).toContainText('09:00–10:30');
  });

  test('clicar num horário vazio já preenche o início e o fim', async ({ page }) => {
    const coluna = page.locator('.coluna').first();
    // 14:00 fica a 14 horas do topo da grade (rolagem começa em 07:00, então usa o deslocamento visível).
    await page.locator('.grade-scroll').evaluate(el => { el.scrollTop = 0; });
    await coluna.click({ position: { x: 10, y: 14 * 56 + 2 } });
    await expect(page.locator('#formCompromisso')).toBeVisible();
    await expect(page.locator('#compInicio')).toHaveValue('14:00');
    await expect(page.locator('#compFim')).toHaveValue('15:00');
  });

  test('fim antes do início é recusado', async ({ page }) => {
    await page.click('#btnNovoCompromisso');
    await page.fill('#compNome', 'Errado');
    await page.fill('#compInicio', '11:00');
    await page.fill('#compFim', '10:00');
    await page.click('#btnSalvarComp');
    await expect(page.locator('#statusComp')).toHaveText('O fim precisa ser depois do início.');
    await expect(page.locator('#formCompromisso')).toBeVisible();
  });

  test('edita e exclui um compromisso', async ({ page }) => {
    await page.click('#btnNovoCompromisso');
    await page.fill('#compNome', 'Antigo');
    await page.click('#btnSalvarComp');
    await page.click('.evento');
    await expect(page.locator('#compTitulo')).toHaveText('Editar compromisso');
    await page.fill('#compNome', 'Novo nome');
    await page.click('#btnSalvarComp');
    await expect(page.locator('.evento')).toContainText('Novo nome');

    await page.click('.evento');
    await page.click('#btnExcluirComp');
    await page.click('#btnExcluirComp');
    await expect(page.locator('.evento')).toHaveCount(0);
  });

  test('alterna entre dia e semana', async ({ page }) => {
    await expect(page.locator('.coluna')).toHaveCount(1);
    await page.click('#agSemana');
    await expect(page.locator('.coluna')).toHaveCount(7);
    await expect(page.locator('#agSemana')).toHaveAttribute('aria-pressed', 'true');
    await page.click('#agDia');
    await expect(page.locator('.coluna')).toHaveCount(1);
  });

  test('navega para o dia seguinte e volta para hoje', async ({ page }) => {
    const hoje = await page.locator('#agTitulo').textContent();
    await page.click('#agProximo');
    await expect(page.locator('#agTitulo')).not.toHaveText(hoje);
    await page.click('#agHoje');
    await expect(page.locator('#agTitulo')).toHaveText(hoje);
  });

  test('a grade mostra as 24 horas', async ({ page }) => {
    await expect(page.locator('.hora-rot')).toHaveCount(24);
    await expect(page.locator('.hora-rot').first()).toHaveText('00:00');
  });

  test('o compromisso continua depois de recarregar', async ({ page }) => {
    await page.click('#btnNovoCompromisso');
    await page.fill('#compNome', 'Persistente');
    await page.click('#btnSalvarComp');
    await page.reload();
    await c.irAba(page, 'agenda');
    await expect(page.locator('.evento', { hasText: 'Persistente' })).toHaveCount(1);
  });
}

test('o texto do lembrete continua depois de recarregar', async ({ page }) => {
  await page.fill('#textoLembrete', 'Revisar derivadas');
  await page.click('#btnSalvarLembrete');
  await page.reload();
  await c.irAba(page, 'agenda');
  await expect(page.locator('#textoLembrete')).toHaveValue('Revisar derivadas');
});
