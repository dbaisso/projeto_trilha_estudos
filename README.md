# Trilha de estudo

Painel pessoal para estudar playlists do YouTube. Organize os vídeos por tópico, acompanhe o progresso, cronometre sessões de foco, receba lembretes, gere resumos e lições de casa com IA e tire dúvidas com um tutor.

## Funcionalidades

- **Várias trilhas:** crie uma trilha por matéria ou playlist. Cada uma tem seu próprio progresso em um círculo.
- **Trilha por tópicos:** cole a lista de vídeos no formato `Título | link`. Linhas começando com `#` viram tópicos recolhíveis.
- **Progresso:** cada trilha mostra o percentual de vídeos concluídos. No topo, o progresso geral ou o da trilha aberta aparece no texto de resumo.
- **Continuar de onde parei:** o último vídeo aberto em cada trilha fica salvo, com um botão para voltar direto a ele.
- **Foco:** cronômetro com técnicas prontas (Pomodoro, blocos longos, ciclo de 90 min e blocos curtos) ou tempos personalizados. Os minutos de foco são contados por dia.
- **Agenda:** lembrete diário no horário e dias escolhidos. Funciona enquanto a página estiver aberta.
- **Resumos:** anotações, resumo e palavras-chave por vídeo, com opção de gerar com IA a partir das anotações.
- **Resumo do dia:** resumo gerado com IA a partir dos vídeos concluídos no dia.
- **Lição de casa:** 10 a 20 exercícios gerados com base nos vídeos concluídos ou no último aberto, com gabarito escondido.
- **Tutor:** conversa para tirar dúvidas de qualquer matéria, com explicação passo a passo.

## Como usar

1. Abra `index.html` no navegador.
2. Na aba **Trilhas**, crie uma trilha, abra-a e cole a lista de vídeos em "Montar ou substituir esta trilha".
3. Crie outras trilhas pela aba **Trilhas** para estudar mais de uma coisa ao mesmo tempo. Marque os vídeos conforme assiste e use a aba **Foco** para estudar em blocos.
4. Em **Resumos**, escreva anotações e gere resumos. Em **Tutor**, gere a lição de casa e tire dúvidas.

Formato da lista:

```
# Introdução
Aula 1: o que é função | https://www.youtube.com/watch?v=...
Aula 2: domínio | https://youtu.be/...

# Derivadas
Aula 3: regra da cadeia | https://www.youtube.com/watch?v=...
```

## Onde os dados ficam

Tudo é salvo no `localStorage` do navegador em que a página está aberta. Não há servidor nem conta. Se trocar de navegador ou dispositivo, ou limpar os dados do site, o progresso se perde. Ainda não há exportação de dados. Para guardar uma cópia, copie as anotações e os resumos manualmente.

## Limitações

- O YouTube não pode ser incorporado. Os vídeos abrem em nova aba.
- Os títulos e links não são lidos automaticamente da playlist. É preciso colá-los.
- Lembretes e o cronômetro só funcionam com a página aberta.
- A IA não assiste aos vídeos. Os resumos e a lição usam os títulos, as anotações e os resumos que você escrever. Para resultados melhores, cole a transcrição do vídeo nas anotações.

## Servidor local (importar playlists, transcrições e exercícios)

A pasta `backend/` tem um servidor em Java que usa o yt-dlp e a API da Anthropic. Veja `backend/README.md`. Com o servidor rodando, o botão **Importar** na trilha e o botão **Buscar transcrição** na aba Resumos passam a funcionar.

## Estrutura

```
index.html   aplicação completa (HTML, CSS e JavaScript em um único arquivo)
backend/     servidor local em Java para o yt-dlp e a IA (opcional)
README.md    este arquivo
LICENSE      licença do projeto
```

## Licença

Este projeto usa a licença MIT. Veja o arquivo `LICENSE`.
