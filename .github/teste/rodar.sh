# Abre o app em cada variante, rola a tela e guarda as imagens e a árvore de peças.
set -u
mkdir -p saida && cd saida
APP=com.fitmeleon.app
variante() {
  nome=$1; shift
  echo "== $nome: $*"
  xcrun simctl terminate booted $APP 2>/dev/null
  rm -rf /tmp/arv
  xcrun simctl launch booted $APP "$@" || return
  sleep 9
  xcrun simctl io booted recordVideo --codec h264 --force "$nome.mp4" > /dev/null 2>&1 &
  gravando=$!
  timeout 240 maestro test --no-ansi -e NOME="$nome" ../.github/teste/gestos.yaml 2>&1 | grep -v '^$' | tail -14
  kill -INT $gravando; wait $gravando
  xcrun simctl io booted screenshot "$nome-9-fim.png" > /dev/null 2>&1
  mkdir -p "arv/$nome" && cp /tmp/arv/* "arv/$nome/" 2>/dev/null
}
. ../.github/teste/variantes.sh
ls -R | head -80
