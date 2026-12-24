#!/usr/bin/env bash
# Põe o fitmeleon.com no ar em uma VPS com Ubuntu ou Debian. O mesmo comando atualiza o site depois.
#
#   curl -fsSL https://raw.githubusercontent.com/KaykyFelipe/fitmeleon/main/site/servidor/instalar.sh | bash
#
# Para publicar outra branch: RAMO=nome-da-branch antes de "bash".
set -euo pipefail

RAMO="${RAMO:-main}"
CODIGO="https://github.com/KaykyFelipe/fitmeleon/archive/refs/heads/$RAMO.tar.gz"
DOMINIO=fitmeleon.com
PASTA=/var/www/fitmeleon

diga() { printf '\n\033[1;32m%s\033[0m\n' "$*"; }
pare() { printf '\n\033[1;31m%s\033[0m\n' "$*" >&2; exit 1; }

# Tudo dentro de uma função: se o download do script cair no meio, nada roda.
principal() {
  [ "$(id -u)" = 0 ] || pare "Entre como root (sudo -i) e rode de novo."
  command -v apt-get > /dev/null || pare "Este script é para Ubuntu ou Debian."

  # Outro programa nas portas do site (n8n, Coolify, Apache, painel) não pode ser derrubado sem querer.
  local ocupa
  ocupa=$(ss -Hltnp '( sport = :80 or sport = :443 )' | grep -v '"caddy"' | grep -o '"[^"]*"' | sort -u | tr -d '"' | paste -sd ' ' || true)
  [ -z "$ocupa" ] || pare "As portas 80 e 443 já estão em uso por: $ocupa. Nada foi mudado. Veja \"Já tem outro programa na VPS\" em site/LEIA-ME.md."

  export DEBIAN_FRONTEND=noninteractive
  if ! command -v caddy > /dev/null; then
    diga "Instalando o servidor (Caddy)"
    apt-get update -qq
    apt-get install -y -qq curl gnupg ca-certificates xz-utils logrotate debian-keyring debian-archive-keyring > /dev/null
    curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt > /etc/apt/sources.list.d/caddy-stable.list
    chmod a+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -qq
    apt-get install -y -qq caddy > /dev/null
    # O pacote traz uma página de boas-vindas; no lugar dela entra o site.
    echo 'import /etc/caddy/fitmeleon.caddy' > /etc/caddy/Caddyfile
  fi

  local tmp
  tmp=$(mktemp -d)
  trap 'rm -rf "'"$tmp"'"' EXIT

  diga "Baixando o site (branch $RAMO)"
  curl -fsSL "$CODIGO" | tar -xz -C "$tmp" --strip-components=1

  # O Node só monta as páginas: fica na pasta temporária e some no fim.
  local arq pacote
  case "$(dpkg --print-architecture)" in amd64) arq=x64 ;; arm64) arq=arm64 ;; *) pare "Processador não suportado." ;; esac
  mkdir "$tmp/node"
  ( cd "$tmp/node"
    curl -fsSLO https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt
    pacote=$(grep -o "node-v[0-9.]*-linux-$arq.tar.xz" SHASUMS256.txt)
    curl -fsSLO "https://nodejs.org/dist/latest-v22.x/$pacote"
    grep " $pacote\$" SHASUMS256.txt | sha256sum -c --quiet
    tar -xJf "$pacote" --strip-components=1 )
  diga "Montando as páginas"
  "$tmp/node/bin/node" "$tmp/site/montar.mjs"

  # Copia ao lado e troca no fim, para o site nunca ficar pela metade.
  rm -rf "$PASTA.novo" "$PASTA.velho"
  mkdir -p "$(dirname "$PASTA")"
  cp -r "$tmp/site/pronto" "$PASTA.novo"
  chmod -R a+rX "$PASTA.novo"
  [ ! -d "$PASTA" ] || mv "$PASTA" "$PASTA.velho"
  mv "$PASTA.novo" "$PASTA"
  rm -rf "$PASTA.velho"

  diga "Ligando o servidor"
  install -m 644 "$tmp/site/servidor/fitmeleon.caddy" /etc/caddy/fitmeleon.caddy
  install -m 644 "$tmp/site/servidor/logrotate" /etc/logrotate.d/fitmeleon
  grep -q '^import /etc/caddy/fitmeleon.caddy' /etc/caddy/Caddyfile || printf '\nimport /etc/caddy/fitmeleon.caddy\n' >> /etc/caddy/Caddyfile
  if command -v ufw > /dev/null && ufw status | grep -q '^Status: active'; then ufw allow 80,443/tcp > /dev/null; fi
  systemctl enable --now caddy > /dev/null 2>&1
  systemctl reload caddy || pare "O Caddy não aceitou a configuração. Veja o motivo com: journalctl -u caddy -n 30"

  conferir
}

conferir() {
  local meus certo=1 nome ip
  meus=" $(hostname -I) "
  for nome in "$DOMINIO" "www.$DOMINIO"; do
    ip=$(getent ahosts "$nome" | awk '{print $1}' | sort -u | paste -sd ' ' || true)
    for i in ${ip:-nenhum}; do
      case "$meus" in *" $i "*) ;; *) certo=0; echo "- $nome aponta para $i" ;; esac
    done
  done
  if [ "$certo" = 0 ]; then
    diga "O site está pronto na VPS, mas o domínio ainda não aponta só para ela."
    echo "IP desta VPS: $(hostname -I | tr ' ' '\n' | grep -m1 -v ':')"
    echo "Acerte o DNS na Hostinger, espere propagar e rode este comando de novo."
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
  pare "O site ainda não respondeu com HTTPS. Confira se as portas 80 e 443 estão liberadas no firewall da VPS, no hPanel, e veja o motivo com: journalctl -u caddy -n 30"
}

principal
