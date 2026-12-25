#!/usr/bin/env bash
# Gera as imagens do manequim. Leia o LEIA-ME.md antes.
#   bash gerar.sh                 os exercícios do catálogo que ainda não têm imagem
#   bash gerar.sh supino-reto     refaz esse, ou vários separados por vírgula
#   bash gerar.sh corpo           o corpo de frente, de costas e girando
#   bash gerar.sh aparelhos       os equipamentos dos filtros
set -euo pipefail
cd "$(dirname "$0")"
RAIZ=../..

if [ ! -x v/bin/python ]; then
  python3 -m venv v
  v/bin/pip -q install bpy numpy pillow
fi

# O corpo do MakeHuman e os pesos dos ossos: uso livre (CC0).
baixar() { [ -f "base/$2" ] || { mkdir -p "$(dirname "base/$2")"; curl -sf -m 120 -o "base/$2" "https://raw.githubusercontent.com/makehumancommunity/$1"; }; }
baixar makehuman/master/makehuman/data/3dobjs/base.obj 3dobjs/base.obj
for t in caucasian-male-young universal-male-young-maxmuscle-averageweight universal-male-young-maxmuscle-minweight universal-male-young-averagemuscle-averageweight \
  height/male-young-maxmuscle-averageweight-maxheight proportions/male-young-maxmuscle-averageweight-idealproportions; do
  baixar "makehuman/master/makehuman/data/targets/macrodetails/$t.target" "targets/macrodetails/$t.target"
done
for f in rig weights; do baixar "mpfb2/master/src/mpfb/data/rigs/standard/$f.game_engine.json" "rigs/$f.game_engine.json"; done

node --input-type=module -e "
  import { writeFileSync } from 'node:fs';
  const { EXERCISES } = await import('$RAIZ/src/workouts/catalog.ts');
  writeFileSync('cat.json', JSON.stringify(EXERCISES.map((e) => ({ id: e.id, name: e.name, p: e.primary, s: e.secondary }))));
"

case "${1:-}" in
  corpo) v/bin/python body.py giro; v/bin/python body.py masks; v/bin/python packbody.py "$RAIZ/assets/body" "$RAIZ/src/workouts"; exit ;;
  aparelhos) v/bin/python equip.py; v/bin/python gearpack.py; exit ;;
esac

if [ -n "${1:-}" ]; then
  ids=$1
  for i in ${1//,/ }; do rm -rf "out/${i:?}"; done
else
  ids=$(node -p "JSON.parse(require('fs').readFileSync('cat.json','utf8')).map((e) => e.id).filter((i) => !require('fs').existsSync('$RAIZ/assets/moves/' + i + '.webp')).join()")
fi
if [ -n "$ids" ]; then
  v/bin/python final.py 0/1 "$ids" | grep pronto
  v/bin/python pack.py "$RAIZ/assets/moves" "$ids"
fi
v/bin/python index.py
