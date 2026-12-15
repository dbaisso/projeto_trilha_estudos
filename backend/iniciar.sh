#!/usr/bin/env bash
# Sobe o servidor local do painel (Linux e macOS). Uso: ./iniciar.sh
# Porta padrão: 8787. Para outra porta: PORTA=9000 ./iniciar.sh
# Chave da IA (opcional, só para gerar exercícios): ANTHROPIC_API_KEY=... ./iniciar.sh
set -e
cd "$(dirname "$0")"

if ! command -v java >/dev/null 2>&1; then
  echo "Java não encontrado. Instale o JDK 21 e rode de novo."; exit 1
fi

if [ -z "$YTDLP" ] && ! command -v yt-dlp >/dev/null 2>&1; then
  echo "yt-dlp não encontrado. Tentando instalar com pip..."
  python3 -m pip install --user -U yt-dlp 2>/dev/null \
    || python3 -m pip install --user --break-system-packages -U yt-dlp \
    || { echo "Não consegui instalar o yt-dlp. Instale manualmente: https://github.com/yt-dlp/yt-dlp"; exit 1; }
  export PATH="$HOME/.local/bin:$PATH"
fi

rm -rf out && mkdir out
find src -name "*.java" > fontes.txt
javac -d out @fontes.txt
rm -f fontes.txt

echo "Servidor do painel em http://127.0.0.1:${PORTA:-8787}  (Ctrl+C para parar)"
exec java -cp out estudo.Main
