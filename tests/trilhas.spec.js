const { test, expect } = require('@playwright/test');
const c = require('./comum');

test.beforeEach(async ({ page }) => { await c.abrirPagina(page); });

test('cria várias trilhas, cada uma com seu próprio progresso', async ({ page }) => {
  await c.criarTrilha(page, 'Cálculo');
  await c.adicionarVideos(page, '# A\nAula 1 | https://youtu.be/aaaaaaaaaaa\nAula 2 | https://youtu.be/bbbbbbbbbbb');
  await page.locator('#topicos input[data-act="done"]').first().check();
  await expect(page.locator('#ringBox')).toHaveAttribute('aria-label', 'Progresso de Cálculo: 50%');
  await c.voltarParaTrilhas(page);

  await c.criarTrilha(page, 'Inglês');
  await c.adicionarVideos(page, 'Aula 1 | https://youtu.be/ccccccccccc');
  await page.locator('#topicos input[data-act="done"]').first().check();
  await c.voltarParaTrilhas(page);

  await expect(page.locator('.trilha-card h3')).toHaveText(['Cálculo', 'Inglês']);
  // 2 de 3 vídeos concluídos no total.
  await expect(page.locator('#resumoTopo')).toContainText('2 trilha(s) · 67% geral');

  await c.abrirTrilhaNaLista(page, 'Inglês');
  await expect(page.locator('#ringBox')).toHaveAttribute('aria-label', 'Progresso de Inglês: 100%');
});

test('agrupa os vídeos por tópico e mostra a contagem', async ({ page }) => {
  await c.criarTrilha(page, 'Matemática');
  await c.adicionarVideos(page, '# Derivadas\nA | https://youtu.be/aaaaaaaaaaa\nB | https://youtu.be/bbbbbbbbbbb\n# Integrais\nC | https://youtu.be/ccccccccccc');
  await expect(page.locator('#topicos details.topic')).toHaveCount(2);
  await expect(page.locator('#topicos .tcount').first()).toHaveText('0/2');
  await expect(page.locator('#topicos .tcount').nth(1)).toHaveText('0/1');
});

test('cada tópico pode ser recolhido e aberto de novo', async ({ page }) => {
  await c.criarTrilha(page, 'Recolher');
  await c.adicionarVideos(page, '# Tópico\nA | https://youtu.be/aaaaaaaaaaa');
  const topico = page.locator('#topicos details.topic').first();
  await expect(topico).toHaveAttribute('open', '');
  await topico.locator('summary').click();
  await expect(topico).not.toHaveAttribute('open', '');
  await topico.locator('summary').click();
  await expect(topico).toHaveAttribute('open', '');
});

test('link sem título recebe nome "Vídeo N"', async ({ page }) => {
  await c.criarTrilha(page, 'Sem título');
  await c.adicionarVideos(page, 'https://youtu.be/aaaaaaaaaaa');
  await expect(page.locator('#topicos')).toContainText('Vídeo 1');
});

test('linhas sem link válido geram erro e não adicionam nada', async ({ page }) => {
  await c.criarTrilha(page, 'Vazia');
  await c.adicionarVideos(page, 'texto sem link\nftp://exemplo.com/arquivo');
  await expect(page.locator('#statusTrilha')).toHaveClass(/err/);
  await expect(page.locator('#topicos')).toContainText('Esta trilha está vazia');
});

test('substituir troca todos os vídeos da trilha', async ({ page }) => {
  await c.criarTrilha(page, 'Troca');
  await c.adicionarVideos(page, 'A | https://youtu.be/aaaaaaaaaaa\nB | https://youtu.be/bbbbbbbbbbb');
  await expect(page.locator('#topicos li')).toHaveCount(2);
  await page.fill('#entrada', 'Nova | https://youtu.be/ddddddddddd');
  await page.click('#btnSubstituir');
  await expect(page.locator('#topicos li')).toHaveCount(1);
  await expect(page.locator('#topicos')).toContainText('Nova');
});

test('limpar a trilha pede confirmação em dois cliques', async ({ page }) => {
  await c.criarTrilha(page, 'Limpeza');
  await c.adicionarVideos(page, 'A | https://youtu.be/aaaaaaaaaaa');
  await page.click('#btnLimpar');
  await expect(page.locator('#btnLimpar')).toHaveText('Clique de novo para apagar os vídeos');
  await expect(page.locator('#topicos li')).toHaveCount(1);
  await page.click('#btnLimpar');
  await expect(page.locator('#topicos')).toContainText('Esta trilha está vazia');
});

test('excluir a trilha pede confirmação em dois cliques', async ({ page }) => {
  await c.criarTrilha(page, 'Descartar');
  await page.click('#btnExcluirTrilha');
  await expect(page.locator('#btnExcluirTrilha')).toHaveText('Clique de novo para excluir');
  await page.click('#btnExcluirTrilha');
  await expect(page.locator('#cards')).toContainText('Você ainda não tem trilhas');
});

test('marcar concluído atualiza o progresso e "continuar de onde parei"', async ({ page }) => {
  await c.criarTrilha(page, 'Continuar');
  await c.adicionarVideos(page, 'A | https://youtu.be/aaaaaaaaaaa\nB | https://youtu.be/bbbbbbbbbbb');
  await expect(page.locator('#ondeParei')).toHaveText('Nenhum ainda');
  await expect(page.locator('#continuar')).toBeHidden();

  // Abrir um vídeo registra o ponto em que a pessoa parou.
  await page.locator('a[data-act="abrir"]').nth(1).click();
  await expect(page.locator('#ondeParei')).toHaveText('B');
  await expect(page.locator('#continuar')).toHaveAttribute('href', 'https://youtu.be/bbbbbbbbbbb');
  await expect(page.locator('#continuar')).toBeVisible();
});

test('a lista de trilhas continua depois de recarregar a página', async ({ page }) => {
  await c.criarTrilha(page, 'Inglês');
  await page.reload();
  await c.voltarParaTrilhas(page);
  await expect(page.locator('.trilha-card h3')).toHaveText(['Inglês']);
});

test('migra a lista antiga de vídeos para a trilha "Minha trilha"', async ({ page }) => {
  await c.gravarEstado(page, {
    videos: [{ id: 'a1', topic: 'Geral', title: 'Vídeo antigo', url: 'https://youtu.be/aaaaaaaaaaa', done: false, notes: '', summary: '', keywords: '', doneAt: '' }],
  });
  await expect(page.locator('.trilha-card h3')).toHaveText(['Minha trilha']);
  await expect(page.locator('.trilha-card small')).toContainText('0 de 1 vídeos');
});

test('edita o nome da trilha e a mudança aparece na lista', async ({ page }) => {
  await c.criarTrilha(page, 'Nome antigo');
  await page.click('#btnEditarNome');
  await page.fill('#editarNome', '  Cálculo II  ');
  await page.click('#btnSalvarNome');
  await expect(page.locator('#detalheNome')).toHaveText('Cálculo II');
  await expect(page.locator('#statusNome')).toHaveText('Nome atualizado.');
  await c.voltarParaTrilhas(page);
  await expect(page.locator('.trilha-card h3')).toHaveText(['Cálculo II']);
});

test('o nome editado continua depois de recarregar', async ({ page }) => {
  await c.criarTrilha(page, 'Antes');
  await page.click('#btnEditarNome');
  await page.fill('#editarNome', 'Depois');
  await page.press('#editarNome', 'Enter');
  await page.reload();
  await c.voltarParaTrilhas(page);
  await expect(page.locator('.trilha-card h3')).toHaveText(['Depois']);
});

test('nome vazio não é salvo e o cancelamento mantém o nome', async ({ page }) => {
  await c.criarTrilha(page, 'Original');
  await page.click('#btnEditarNome');
  await page.fill('#editarNome', '   ');
  await page.click('#btnSalvarNome');
  await expect(page.locator('#statusNome')).toHaveText('Dê um nome para a trilha.');
  await expect(page.locator('#detalheNome')).toHaveText('Original');
  await page.click('#btnCancelarNome');
  await expect(page.locator('#formNome')).toBeHidden();
});
