# Abre o app em cada variante, rola a tela e guarda as imagens e a árvore de peças.
set -u
set -m # sem isto, o que roda em segundo plano ignora o pedido de parar
mkdir -p saida && cd saida
APP=com.fitmeleon.app
# O Mac não tem o comando timeout.
limite() { perl -e 'alarm shift; exec @ARGV' "$@"; }
parar() {
  kill -INT "$1" 2>/dev/null
  for _ in $(seq 20); do kill -0 "$1" 2>/dev/null || return; sleep 1; done
  echo "a gravação não fechou"; kill -9 "$1"
}
roteiro() {
  limite 420 maestro test --no-ansi -e NOME="$1" "../.github/teste/$2.yaml" 2>&1 | grep -v '^$' | tail -30
}
abrir() {
  xcrun simctl terminate booted $APP 2>/dev/null
  xcrun simctl launch booted $APP "$@"
  sleep 9
}
variante() {
  nome=$1; roteiros=$2; shift 2
  echo "== $(date +%T) $nome: $*"
  rm -rf /tmp/arv
  abrir "$@"
  xcrun simctl io booted screenshot "$nome-00-abriu.png" > /dev/null 2>&1
  xcrun simctl io booted recordVideo --codec h264 --force "$nome.mp4" > /dev/null 2>&1 &
  gravando=$!
  sleep 3
  for r in $roteiros; do
    [ "$r" = gestos ] || abrir "$@"
    roteiro "$nome" "$r"
    xcrun simctl io booted screenshot "$nome-$r-fim.png" > /dev/null 2>&1
  done
  parar $gravando
  find ~/.maestro/tests -name '*.png' -exec cp {} . \; 2>/dev/null
  mkdir -p "arv/$nome" && cp /tmp/arv/* "arv/$nome/" 2>/dev/null
}
. ../.github/teste/variantes.sh
ls -R | head -80
