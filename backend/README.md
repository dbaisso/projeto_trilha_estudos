# Servidor local do painel de estudo

Pequeno servidor em Java (JDK 21, sem dependências externas) que o painel usa para:

- **importar uma playlist** do YouTube (títulos e links), usando o yt-dlp;
- **buscar a transcrição** (legendas automáticas ou manuais) de um vídeo;
- **gerar exercícios** pela API da Anthropic, a partir dos resumos, palavras-chave e transcrições.

O servidor escuta só em `127.0.0.1`, então nada fica exposto na rede.

## Pré-requisitos

1. **JDK 21** (`java -version`).
2. **yt-dlp** instalado e no PATH (`yt-dlp --version`). Se estiver em outro lugar, defina `YTDLP=/caminho/do/yt-dlp`.
3. Para a IA: uma chave da API da Anthropic em `ANTHROPIC_API_KEY`.

## Como rodar (um comando)

- **Linux/macOS:** dentro da pasta `backend`, rode `./iniciar.sh`
- **Windows:** dê dois cliques em `iniciar.bat` (ou rode no Prompt de Comando)

O script confere o Java, instala o yt-dlp com pip se ele não existir, compila e sobe o servidor em `http://127.0.0.1:8787`. Deixe a janela aberta enquanto estuda; para parar, use Ctrl+C.

Opções: `PORTA=9000 ./iniciar.sh` troca a porta (lembre de ajustar `SERVIDOR` no `index.html`). `ANTHROPIC_API_KEY=sua-chave ./iniciar.sh` habilita a geração de exercícios.

Teste rápido, com o servidor no ar:

```bash
curl http://127.0.0.1:8787/api/saude
```

## Rotas

| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/saude` | confirma que o servidor está no ar |
| GET | `/api/playlist?url=...` | devolve `titulo`, `canal` e `videos[{id, titulo, url}]` |
| GET | `/api/transcricao?id=VIDEO_ID` | devolve `texto` com a transcrição corrida |
| POST | `/api/exercicios` | corpo JSON `{"base":[{titulo,resumo,palavrasChave,transcricao}], "quantidade":15}`; devolve `exercicios` e `gabarito` |
| POST | `/api/registro` | corpo JSON `{"linhas": [...]}`; acrescenta as linhas ao arquivo de registro local (`backend/registro/atividades.txt`) |

## Limites e cuidados

- A playlist precisa ser pública ou não listada. Playlists privadas precisam de login no yt-dlp (`--cookies-from-browser`), que ainda não está configurado aqui.
- Nem todo vídeo tem legenda. Nesses casos a rota de transcrição responde com erro claro.
- As transcrições e os resumos são enviados à API da Anthropic para gerar os exercícios. Não envie conteúdo que você não queira compartilhar.
- Os termos de uso do YouTube restringem o uso e a redistribuição do conteúdo. Use para estudo pessoal.

## Registro de atividades

Cada clique, mudança de campo e erro da página é enviado para `backend/registro/atividades.txt`, uma linha por ação, com data e hora. O registro não aparece na página, e a pasta `registro/` fica fora do Git. Para trocar o arquivo, use `REGISTRO=/caminho/arquivo.txt`. Se o servidor estiver desligado, as ações ficam guardadas no navegador e são enviadas na próxima vez.

