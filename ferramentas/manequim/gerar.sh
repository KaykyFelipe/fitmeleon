#!/usr/bin/env bash
# Gera as imagens do manequim. Leia o LEIA-ME.md antes.
#   bash gerar.sh                 os exercícios do catálogo que ainda não têm imagem
#   bash gerar.sh supino-reto     refaz esse, ou vários separados por vírgula
#   PROCESSOS=4 bash gerar.sh     quatro exercícios de cada vez
#   bash gerar.sh corpo           o corpo de frente, de costas e girando
#   bash gerar.sh aparelhos       os equipamentos dos filtros
set -euo pipefail
cd "$(dirname "$0")"
RAIZ=../..

if [ ! -x v/bin/python ]; then
  python3 -m venv v
  v/bin/pip -q install bpy numpy pillow scipy OpenEXR
fi

# O corpo do MakeHuman e os pesos dos ossos: uso livre (CC0).
baixar() { [ -f "base/$2" ] || { mkdir -p "$(dirname "base/$2")"; curl -sf -m 120 -o "base/$2" "https://raw.githubusercontent.com/makehumancommunity/$1"; }; }
baixar makehuman/master/makehuman/data/3dobjs/base.obj 3dobjs/base.obj
for t in caucasian-male-young universal-male-young-maxmuscle-averageweight universal-male-young-maxmuscle-minweight universal-male-young-averagemuscle-averageweight \
  height/male-young-maxmuscle-averageweight-maxheight proportions/male-young-maxmuscle-averageweight-idealproportions; do
  baixar "makehuman/master/makehuman/data/targets/macrodetails/$t.target" "targets/macrodetails/$t.target"
done
for f in rig weights; do baixar "mpfb2/master/src/mpfb/data/rigs/standard/$f.game_engine.json" "rigs/$f.game_engine.json"; done

# Os músculos: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.
BP=https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST
if [ ! -d base/bodyparts3d/isa_BP3D_4.0_obj_99 ]; then
  mkdir -p base/bodyparts3d
  for t in isa partof; do curl -sf -m 300 -o "base/bodyparts3d/${t}_element_parts.txt" "$BP/${t}_element_parts.txt"; done
  # São 142 MB e a conexão deles costuma cair: tenta de novo de onde parou.
  for _ in $(seq 40); do curl -sf -C - -o base/bodyparts3d/isa.zip "$BP/isa_BP3D_4.0_obj_99.zip" && break; unzip -tq base/bodyparts3d/isa.zip >/dev/null 2>&1 && break; sleep 3; done
  unzip -q -o base/bodyparts3d/isa.zip -d base/bodyparts3d
fi

# O corpo com a anatomia encaixada e pintada. Apague a pasta corpo para refazer.
if [ ! -f corpo/pele.npz ]; then
  mkdir -p corpo
  cc -O3 -shared -fPIC -o corpo/rast.so rast.c -lm
  for passo in malha encaixe anatomia textura cor; do v/bin/python "$passo.py"; done
fi

node --input-type=module -e "
  import { writeFileSync } from 'node:fs';
  const { EXERCISES } = await import('$RAIZ/src/workouts/catalog.ts');
  writeFileSync('cat.json', JSON.stringify(EXERCISES.map((e) => ({ id: e.id, name: e.name, p: e.primary, s: e.secondary }))));
"

case "${1:-}" in
  corpo) v/bin/python body.py giro; v/bin/python body.py masks; v/bin/python packbody.py "$RAIZ/assets/body" "$RAIZ/src/workouts"; exit ;;
  esportes) # bash gerar.sh esportes futebol,volei. Sem os nomes, refaz os 17.
    nomes=${2:-futebol,volei,basquete,handebol,tenis,tenis-de-mesa,badminton,muay-thai,boxe,judo,carate,natacao,surfe,remo,ioga,skate,danca}
    v/bin/python final_esporte.py "$nomes"; v/bin/python pack_esporte.py "$RAIZ" "$nomes"; exit ;;
  aparelhos) v/bin/python equip.py; v/bin/python gearpack.py; exit ;;
esac

if [ -n "${1:-}" ]; then
  ids=$1
  for i in ${1//,/ }; do rm -rf "out/${i:?}"; done
else
  # Quem usa as imagens de outro exercício (IGUAL, em quadros.py) não precisa das suas.
  ids=$(v/bin/python -c "import json,os; from quadros import IGUAL; print(','.join(e['id'] for e in json.load(open('cat.json')) if e['id'] not in IGUAL and not os.path.exists('$RAIZ/assets/moves/'+e['id']+'.webp')))")
fi
if [ -n "$ids" ]; then
  # Cada processo pega o próximo exercício livre. Um usa cerca de 1,7 GB de memória: PROCESSOS=4 bash gerar.sh, em uma máquina de 16 GB.
  find out -name pego -type d -empty -delete 2>/dev/null || true
  for _ in $(seq "${PROCESSOS:-1}"); do v/bin/python final.py "$ids" | grep pronto & sleep 1; done; wait
  v/bin/python pack.py "$RAIZ/assets/moves" "$ids"
fi
v/bin/python index.py
