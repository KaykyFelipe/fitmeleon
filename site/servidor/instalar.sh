#!/usr/bin/env bash
# Põe o fitmeleon.com no ar em um contêiner Docker chamado fitmeleon-site. O mesmo comando atualiza o site depois.
#
#   curl -fsSL https://raw.githubusercontent.com/KaykyFelipe/fitmeleon/main/site/servidor/instalar.sh | bash
#
# Para publicar outra branch: RAMO=nome-da-branch antes de "bash".
# Se um Caddy em contêiner já usa as portas 80 e 443: CADDY=nome-do-contêiner antes de "bash", só na primeira vez.
set -euo pipefail

RAMO="${RAMO:-main}"
export CODIGO="${CODIGO:-https://github.com/KaykyFelipe/fitmeleon.git#$RAMO}"
DOMINIO=fitmeleon.com
NOME=fitmeleon-site
PASTA=/opt/$NOME
PEDIDO="${CADDY:-}"
# A escolha da primeira vez fica guardada para as atualizações.
[ ! -f "$PASTA/.env" ] || . "$PASTA/.env"
CADDY="${PEDIDO:-${CADDY:-}}"
export PORTA="${PORTA:-8095}"

diga() { printf '\n\033[1;32m%s\033[0m\n' "$*"; }
pare() { printf '\n\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }

# Tudo dentro de uma função: se o download do script cair no meio, nada roda.
principal() {
  [ "$(id -u)" = 0 ] || pare "Entre como root (sudo -i) e rode de novo."

  # A primeira versão deste script instalava o Caddy direto na VPS. Se ele só serve este site, dá lugar ao contêiner.
  if [ "$(cat /etc/caddy/Caddyfile 2> /dev/null)" = 'import /etc/caddy/fitmeleon.caddy' ]; then
    systemctl disable --now caddy > /dev/null 2>&1 || true
  fi

  # Outro programa nas portas do site (n8n, Coolify, Apache, painel) não pode ser derrubado sem querer.
  if [ -z "$CADDY" ] && [ -z "$(docker ps -q --filter "name=^$NOME\$" 2> /dev/null)" ]; then
    local ocupa
    ocupa=$( { docker ps --filter publish=80 --filter publish=443 --format 'contêiner {{.Names}}' 2> /dev/null || true
      ss -Hltnp '( sport = :80 or sport = :443 )' | grep -o '"[^"]*"' | tr -d '"' | grep -v '^docker-proxy$' || true; } | sort -u | paste -sd ',' )
    [ -z "$ocupa" ] || pare "As portas 80 e 443 já estão em uso por: $ocupa. O site não foi instalado. Veja \"Já tem outro programa na VPS\" em site/LEIA-ME.md."
  fi

  if ! command -v docker > /dev/null; then
    diga "Instalando o Docker"
    curl -fsSL https://get.docker.com | sh > /dev/null
  fi
  docker compose version > /dev/null 2>&1 || pare "Falta o Docker Compose. Instale com: apt-get install -y docker-compose-plugin"

  diga "Montando e ligando o contêiner $NOME (branch $RAMO)"
  mkdir -p "$PASTA"
  local arquivos=(docker-compose.yml) usar=() a
  [ -z "$CADDY" ] || arquivos+=(docker-compose.interno.yml)
  for a in "${arquivos[@]}"; do
    curl -fsSL "https://raw.githubusercontent.com/KaykyFelipe/fitmeleon/$RAMO/site/$a" -o "$PASTA/$a"
    usar+=(-f "$PASTA/$a")
  done
  docker compose "${usar[@]}" up -d --build < /dev/null
  if [ -n "$CADDY" ]; then
    printf 'CADDY=%s\nPORTA=%s\n' "$CADDY" "$PORTA" > "$PASTA/.env"
    encaixar
  fi
  if command -v ufw > /dev/null && ufw status | grep -q '^Status: active'; then ufw allow 80,443/tcp > /dev/null; fi

  conferir
}

# Acrescenta o fitmeleon.com à configuração do Caddy que já existe. Se algo falhar, a configuração volta como estava.
encaixar() {
  local arquivo copia dentro=/etc/caddy/Caddyfile
  curl -fsS -o /dev/null --retry 10 --retry-delay 1 --retry-all-errors -H "Host: $DOMINIO" "http://127.0.0.1:$PORTA/" || pare "O contêiner $NOME não respondeu na porta $PORTA. O $CADDY não foi mexido."
  arquivo=$(docker inspect "$CADDY" --format "{{range .Mounts}}{{if eq .Destination \"$dentro\"}}{{.Source}}{{end}}{{end}}")
  [ -f "$arquivo" ] || pare "Não achei o Caddyfile do $CADDY na VPS. Ele não foi mexido."
  if docker exec "$CADDY" grep -q "^$DOMINIO {" "$dentro"; then return; fi
  docker exec "$CADDY" cat "$dentro" | cmp -s - "$arquivo" || pare "O Caddyfile em $arquivo mudou e o $CADDY ainda usa o antigo. Nada foi mexido nele."

  diga "Ligando $DOMINIO no $CADDY"
  copia="$PASTA/Caddyfile-antes"
  cp "$arquivo" "$copia"
  # Escreve no mesmo arquivo, sem trocar por outro: o contêiner só enxerga o original.
  cat >> "$arquivo" << FIM

# Site do Fitmeleon (contêiner $NOME)
$DOMINIO {
	reverse_proxy 127.0.0.1:$PORTA
}

www.$DOMINIO {
	redir https://$DOMINIO{uri} permanent
}
FIM
  if ! { docker exec "$CADDY" caddy validate --config "$dentro" --adapter caddyfile && docker exec "$CADDY" caddy reload --config "$dentro" --adapter caddyfile; } > "$PASTA/caddy.log" 2>&1; then
    cat "$copia" > "$arquivo"
    tail -n 5 "$PASTA/caddy.log"
    pare "O $CADDY não aceitou a mudança. A configuração dele voltou como estava."
  fi
  echo "Arquivo mudado: $arquivo (cópia do anterior em $copia)"
}

conferir() {
  local meus certo=1 nome ip i
  meus=" $(hostname -I) "
  for nome in "$DOMINIO" "www.$DOMINIO"; do
    ip=$(getent ahosts "$nome" | awk '{print $1}' | sort -u | paste -sd ' ' || true)
    for i in ${ip:-nenhum}; do
      case "$meus" in *" $i "*) ;; *) certo=0; echo "- $nome aponta para $i" ;; esac
    done
  done
  if [ "$certo" = 0 ]; then
    diga "O contêiner está pronto, mas o domínio ainda não aponta só para esta VPS."
    echo "IP desta VPS: $(hostname -I | tr ' ' '\n' | grep -m1 -v ':')"
    echo "Acerte o DNS na Hostinger, espere propagar e rode este comando de novo."
    # Sem DNS, o pedido de certificado falharia várias vezes à toa; a próxima execução liga de novo.
    docker stop "$NOME" > /dev/null
    return
  fi
  diga "Pedindo o certificado HTTPS (até 1 minuto)"
  for _ in $(seq 12); do
    if curl -fsS -o /dev/null -m 5 "https://$DOMINIO/" 2> /dev/null; then
      diga "No ar: https://$DOMINIO"
      return
    fi
    sleep 5
  done
  pare "O site ainda não respondeu com HTTPS. Confira se as portas 80 e 443 estão liberadas no firewall da VPS, no hPanel, e veja o motivo com: docker logs --tail 30 ${CADDY:-$NOME}"
}

principal
