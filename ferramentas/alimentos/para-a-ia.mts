// Tira da tabela do aplicativo a lista curta que o servidor da IA usa (ponte/alimentos.json). Uso: node para-a-ia.mts
import { writeFileSync } from 'node:fs';

import { FOODS } from '../../src/nutrition/food-list.ts';
import { unitName, weightUnit } from '../../src/nutrition/foods.ts';

export const short = () => FOODS.map((f) => [f.id, f.name, f.units.slice(0, 2).map(([key, g]) => `${unitName(key)} ${g} ${weightUnit(f)}`).join(', ')]);

if (import.meta.main) writeFileSync(new URL('../../ponte/alimentos.json', import.meta.url), `[\n${short().map((f) => JSON.stringify(f)).join(',\n')}\n]\n`);
