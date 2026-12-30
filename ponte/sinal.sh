#!/bin/sh
# Mantém o contêiner da CLI ligado e diz à ponte, a cada minuto, que ele está de pé e em que versão.
cd /home/node/estado || exit 1
vez=0
while :; do
  [ $((vez % 10)) -ne 0 ] || versao=$(claude --version 2> /dev/null | cut -d ' ' -f 1)
  printf '%s\n' "$versao" > versao.novo && mv versao.novo versao
  vez=$((vez + 1))
  sleep 60
done
