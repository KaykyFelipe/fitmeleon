"""Índice das imagens dos exercícios."""
import json,os
from quadros import CICLO,PARTES,DESCE,VOLTAS,IGUAL
c=json.load(open('cat.json')); A='../../assets/moves'
arte=lambda i:IGUAL.get(i,i) # quem faz o mesmo movimento usa as mesmas imagens
have=[e['id'] for e in c if os.path.exists(f'{A}/{arte(e["id"])}.webp')]
o="""// Gerado junto com as imagens de assets/moves. Não mude à mão.

/** O corpo e, em outra imagem, a mancha do músculo aceso, que recebe a cor. */
export type Pair = [body: number, lit: number];

/**
 * `sheets`: as folhas de quadros, que se alternam: com duas, a primeira tem os pares e a segunda os ímpares.
 * `first`: a primeira pose, nítida, para esperar as folhas. `still`: a imagem parada e pequena das listas.
 * `loop`: anda em círculo, com esse tanto de quadros ao todo, e dá `turns` voltas em uma volta do relógio. `down`: começa descendo, como o agachamento.
 */
export type MoveArt = { sheets: Pair[]; first: Pair; still: Pair; loop?: number; turns?: number; down?: true; pace?: string };

/** Passos de cada folha, da primeira pose à última. */
export const STEPS = 15;

/** Cada um só entra na memória quando aparece pela primeira vez: são mais de três mil imagens. */
export const MOVE_ART: Partial<Record<string, () => MoveArt>> = {
"""
par=lambda n:f"[require('@/assets/moves/{n}.webp'), require('@/assets/moves/{n}-lit.webp')]"
for i in have:
    a=arte(i); fs=[par(a if p==0 else f'{a}-{p+1}') for p in range(PARTES.get(a,2))]
    o+=f"  '{i}': () => ({{\n    sheets: [\n"+''.join(f'      {x},\n' for x in fs)+f"    ],\n    first: {par(a+'-first')},\n    still: {par(a+'-still')},\n"+(f'    loop: {CICLO[a]},\n    turns: {VOLTAS.get(a,16)},\n' if a in CICLO else '')+('    down: true,\n' if a in DESCE else '')+'  }),\n'
open('../../src/workouts/move-art.ts','w').write(o+'};\n'); print(len(have),'de',len(c))
