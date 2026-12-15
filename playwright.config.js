// Configuração dos testes do painel. O index.html é aberto direto do disco.
module.exports = {
  testDir: './tests',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { browserName: 'chromium' },
};
