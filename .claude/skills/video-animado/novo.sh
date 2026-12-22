#!/usr/bin/env bash
# Cria um projeto de vídeo pronto para editar.
#   bash novo.sh <pasta> [--marca fitmeleon|modelo] [--exemplo fitmeleon-app|fitmeleon-remix|fitmeleon-fisico] [--remix]
# --remix instala também o que a skill remix-musica usa para trabalhar com uma música pronta.
set -euo pipefail
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; PASTA="${1:?uso: bash novo.sh <pasta> [--marca fitmeleon|modelo] [--exemplo fitmeleon-app]}"; shift; MARCA=""; EX=""; REMIX=0; SOM="$AQUI/../remix-musica/ferramentas"
while [ $# -gt 0 ]; do case "$1" in --marca) MARCA="$2"; shift 2;; --exemplo) EX="$2"; shift 2;; --remix) REMIX=1; shift;; *) echo "opção desconhecida: $1"; exit 1;; esac; done
[ -n "$MARCA" ] || case "$EX" in fitmeleon-*) MARCA=fitmeleon;; *) MARCA=modelo;; esac
[ -d "$AQUI/marcas/$MARCA" ] || { echo "marca '$MARCA' não existe. Há: $(ls "$AQUI/marcas" | tr '\n' ' ')"; exit 1; }
[ -z "$EX" ] || [ -d "$AQUI/exemplos/$EX" ] || { echo "exemplo '$EX' não existe. Há: $(ls "$AQUI/exemplos" | tr '\n' ' ')"; exit 1; }
[ -e "$PASTA" ] && [ -n "$(ls -A "$PASTA" 2>/dev/null)" ] && { echo "a pasta $PASTA já tem arquivos; escolha outra"; exit 1; }
for c in node npm python3 ffmpeg ffprobe; do command -v $c >/dev/null || { echo "falta instalar: $c"; exit 1; }; done
mkdir -p "$PASTA"; cp -r "$AQUI/motor/." "$PASTA/"; cp -r "$AQUI/marcas/$MARCA/." "$PASTA/"; cp "$SOM"/*.py "$SOM"/preparar.sh "$PASTA/"
if [ -n "$EX" ]; then rm -rf "$PASTA/scenes"; cp -r "$AQUI/exemplos/$EX/." "$PASTA/"; fi
chmod -R u+w "$PASTA"; cd "$PASTA"
[ -f package.json ] || echo '{"name":"video","private":true}' > package.json
# O Playwright só entra se ainda não houver um instalado, para não trocar a versão que já combina com o navegador
PW=""; node -e "require.resolve('playwright')" 2>/dev/null || PW=playwright
npm i --no-audit --no-fund --silent gsap@3 three@0 $PW $(cat fontes.txt 2>/dev/null || true) & P1=$!
bash preparar.sh $([ $REMIX = 1 ] && echo --remix) & P2=$!
wait $P1; wait $P2
echo "projeto em $PWD (marca $MARCA${EX:+, exemplo $EX})"
