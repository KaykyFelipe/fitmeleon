#!/usr/bin/env bash
# Liga a VPS ao painel dos donos. O mesmo comando atualiza a ponte e a Claude CLI depois.
#
#   curl -fsSL https://raw.githubusercontent.com/KaykyFelipe/fitmeleon/main/ponte/instalar.sh | bash
#
# Para usar outra branch: RAMO=nome-da-branch antes de "bash". Outra pasta do projeto: PROJETO=/caminho, só na primeira vez.
set -euo pipefail

RAMO="${RAMO:-main}"
export CODIGO="${CODIGO:-https://github.com/KaykyFelipe/fitmeleon.git#$RAMO:ponte}"
ORIGEM="${ORIGEM:-https://raw.githubusercontent.com/KaykyFelipe/fitmeleon/$RAMO/ponte}"
PASTA="${PASTA:-/opt/fitmeleon-ponte}"
PEDIDO="${PROJETO:-}"
[ ! -f "$PASTA/.env" ] || . "$PASTA/.env"

diga() { printf '\n\033[1;32m%s\033[0m\n' "$*"; }
pare() { printf '\n\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }

# Tudo dentro de uma função: se o download do script cair no meio, nada roda.
principal() {
  local codigo='' chave='' antigo=''
  [ "$(id -u)" = 0 ] || pare "Entre como root (sudo -i) e rode de novo."
  docker compose version > /dev/null 2>&1 || pare "Falta o Docker com o Compose nesta máquina."

  # O claude-cli criado à mão dá lugar ao do compose, com a mesma pasta do projeto.
  if docker inspect claude-cli > /dev/null 2>&1 && [ "$(docker inspect claude-cli --format '{{index .Config.Labels "com.docker.compose.project"}}')" != fitmeleon-ponte ]; then
    antigo=$(docker inspect claude-cli --format '{{range .Mounts}}{{if eq .Destination "/home/node/projeto"}}{{.Source}}{{end}}{{end}}')
  fi
  export PROJETO="${PEDIDO:-${PROJETO:-${antigo:-/opt/fitmeleon-cli}}}"
  [ -d "$PROJETO" ] || pare "Não achei a pasta do projeto em $PROJETO. Rode de novo com PROJETO=/caminho/certo antes de \"bash\"."

  mkdir -p "$PASTA" && chmod 700 "$PASTA"
  if [ -s "$PASTA/codigo" ]; then
    printf 'Cole o código do painel, ou só aperte Enter para manter o atual: '
  else
    printf 'Cole o código do painel (aba IA) e aperte Enter: '
  fi
  # O código não aparece na tela nem fica no histórico de comandos.
  read -rs codigo < "${ENTRADA:-/dev/tty}" || true
  echo
  if [ -n "$codigo" ]; then
    case "$codigo" in fitmeleon-?*) ;; *) pare "Este não é o código do painel. Ele começa com fitmeleon-." ;; esac
    (umask 077 && printf '%s\n' "$codigo" > "$PASTA/codigo")
    chown 1000:1000 "$PASTA/codigo"
  fi
  [ -s "$PASTA/codigo" ] || pare "Sem o código, a ponte não conecta. Nada foi mudado."

  if [ -s "$PASTA/chave" ]; then
    printf 'Cole a chave da API da Claude, ou só aperte Enter para manter a atual: '
  else
    printf 'Cole a chave da API da Claude (sk-ant-...), ou só aperte Enter para deixar para depois: '
  fi
  read -rs chave < "${ENTRADA_CHAVE:-/dev/tty}" || true
  echo
  chave=$(printf '%s' "$chave" | tr -d '[:space:]')
  if [ -n "$chave" ]; then
    case "$chave" in sk-ant-?*) ;; *) pare "Esta não é uma chave da API da Claude. Ela começa com sk-ant-." ;; esac
    (umask 077 && printf '%s\n' "$chave" > "$PASTA/chave")
  fi
  # Sem chave, o arquivo vazio existe do mesmo jeito: sem ele, o Docker criaria uma pasta no lugar.
  [ -e "$PASTA/chave" ] || (umask 077 && : > "$PASTA/chave")
  chown 1000:1000 "$PASTA/chave"

  diga "Montando a Claude CLI, a ponte e a IA (branch $RAMO)"
  curl -fsSL "$ORIGEM/docker-compose.yml" -o "$PASTA/docker-compose.yml"
  printf 'PROJETO=%q\n' "$PROJETO" > "$PASTA/.env"
  docker volume create claude-login > /dev/null
  # Com --pull e --no-cache na CLI, a versão dela sai sempre a mais nova.
  docker compose -f "$PASTA/docker-compose.yml" build --pull --no-cache cli < /dev/null
  docker compose -f "$PASTA/docker-compose.yml" build ponte < /dev/null
  # Só agora, com tudo montado: se algo falhar antes, a CLI antiga continua de pé.
  [ -z "$antigo" ] || docker rm -f claude-cli > /dev/null
  docker compose -f "$PASTA/docker-compose.yml" up -d --force-recreate < /dev/null

  diga "Esperando o painel responder"
  for _ in $(seq 30); do
    if docker logs fitmeleon-ponte 2>&1 | grep -q 'Ponte conectada'; then
      diga "Conectada. Veja na aba IA do painel."
      sleep 5
      docker logs fitmeleon-ia 2>&1 | grep -E '^IA (conectada|parada)' | tail -1 || true
      echo "Para abrir a CLI: docker exec -it claude-cli claude"
      return
    fi
    ! docker logs fitmeleon-ponte 2>&1 | grep -q 'não reconhece' || pare "O painel não reconheceu o código. Gere outro na aba IA e rode este comando de novo."
    sleep 2
  done
  docker logs --tail 5 fitmeleon-ponte
  pare "A ponte está ligada, mas ainda não falou com o painel. Ela continua tentando sozinha."
}

principal
