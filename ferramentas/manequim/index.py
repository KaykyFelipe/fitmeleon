"""Índice das imagens dos exercícios."""
import json,os,re,sys
c=json.load(open('cat.json')); A='../../assets/moves'; N=16
CICLO=dict(eval(re.search(r'^CICLO=(\{.*?\})',open('moves.py').read(),re.M)[1]))
have=[e['id'] for e in c if os.path.exists(f'{A}/{e["id"]}.webp')]
o="// Gerado junto com as imagens de assets/moves. Não mude à mão.\n\n/** `sheet` e `lit`: a folha de quadros do corpo e a do músculo aceso. `still` e `stillLit`: as imagens paradas, para as listas. `loop`: anda em círculo, com esse tanto de quadros. */\nexport type MoveArt = { sheet: number; lit: number; still: number; stillLit: number; loop?: number };\n\n/** Quadros de cada movimento, da posição inicial à final. */\nexport const FRAMES = 16;\n\nexport const MOVE_ART: Partial<Record<string, MoveArt>> = {\n"
for i in have: o+=f"  '{i}': {{\n    sheet: require('@/assets/moves/{i}.webp'),\n    lit: require('@/assets/moves/{i}-lit.webp'),\n    still: require('@/assets/moves/{i}-still.webp'),\n    stillLit: require('@/assets/moves/{i}-still-lit.webp'),\n"+(f"    loop: {CICLO[i]},\n" if i in CICLO else '')+"  },\n"
open('../../src/workouts/move-art.ts','w').write(o+'};\n'); print(len(have),'de',len(c))
