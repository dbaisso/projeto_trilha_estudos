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

## Como rodar

```bash
cd backend
javac -d out $(find src -name "*.java")
ANTHROPIC_API_KEY=sua-chave java -cp out estudo.Main
```

O servidor sobe em `http://127.0.0.1:8787`. Para trocar a porta, use `PORTA=9000`. Para trocar o modelo, use `MODELO_IA=...` (padrão: `claude-haiku-5-5`).

Teste rápido:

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

## Limites e cuidados

- A playlist precisa ser pública ou não listada. Playlists privadas precisam de login no yt-dlp (`--cookies-from-browser`), que ainda não está configurado aqui.
- Nem todo vídeo tem legenda. Nesses casos a rota de transcrição responde com erro claro.
- As transcrições e os resumos são enviados à API da Anthropic para gerar os exercícios. Não envie conteúdo que você não queira compartilhar.
- Os termos de uso do YouTube restringem o uso e a redistribuição do conteúdo. Use para estudo pessoal.
