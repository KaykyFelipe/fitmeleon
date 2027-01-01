// Tira da tabela do aplicativo o que o servidor da IA usa: a lista curta (ponte/alimentos.json) e os valores (ponte/valores.json).
// Uso: node para-a-ia.mts
import { writeFileSync } from 'node:fs';

import { FOODS } from '../../src/nutrition/food-list.ts';
import { mostGrams } from '../../src/nutrition/fit.ts';
import { unitName, usualGrams, weightUnit } from '../../src/nutrition/foods.ts';

export const short = () => FOODS.map((f) => [f.id, f.name, f.units.slice(0, 2).map(([key, g]) => `${unitName(key)} ${g} ${weightUnit(f)}`).join(', ')]);
/** Na mesma ordem: id, grupo, calorias, proteína, carboidrato e gordura em 100 g, a porção comum, o máximo em uma refeição e o que contém. */
export const values = () => FOODS.map((f) => [f.id, f.group, ...f.v.slice(0, 4), usualGrams(f), mostGrams(f), f.has ?? []]);

const save = (name: string, rows: unknown[]) => writeFileSync(new URL(`../../ponte/${name}`, import.meta.url), `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
if (import.meta.main) {
  save('alimentos.json', short());
  save('valores.json', values());
}
