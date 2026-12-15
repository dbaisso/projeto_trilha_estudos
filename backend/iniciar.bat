@echo off
rem Sobe o servidor local do painel (Windows). Dê dois cliques ou rode no Prompt.
rem Porta padrão: 8787. Para outra porta, defina PORTA antes de rodar.
cd /d "%~dp0"

where java >nul 2>nul || (echo Java nao encontrado. Instale o JDK 21 e rode de novo. & pause & exit /b 1)

where yt-dlp >nul 2>nul || (
  echo yt-dlp nao encontrado. Tentando instalar com pip...
  py -m pip install --user -U yt-dlp || (echo Nao consegui instalar o yt-dlp. Veja https://github.com/yt-dlp/yt-dlp & pause & exit /b 1)
)

if exist out rmdir /s /q out
mkdir out
dir /s /b src\*.java > fontes.txt
javac -d out @fontes.txt || (del fontes.txt & echo Erro ao compilar. & pause & exit /b 1)
del fontes.txt

echo Servidor do painel em http://127.0.0.1:8787  ^(Ctrl+C para parar^)
java -cp out estudo.Main
pause
