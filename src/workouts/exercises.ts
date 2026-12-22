import type { Activity } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { EXERCISES, sameName, searchExercises } from './catalog.ts';
import { MUSCLES } from './muscles.ts';

/**
 * Sugestões enquanto a pessoa digita: primeiro o que ela já usou, depois o catálogo pelo nome e, por último, pelo
 * músculo ou equipamento ("costas", "polia"), para quem não sabe como o exercício se chama. O nome já digitado por inteiro só entra com `exact`.
 */
export function suggestions(kind: 'gym' | 'moves', typed: string, activities: Activity[], { max = 6, exact = false } = {}): string[] {
  const used = activities.flatMap((a) => (kind === 'gym' ? a.sets.map((s) => s.exercise) : a.moves.map((m) => m.name)));
  // No WOD e em casa valem também os exercícios de academia, depois dos funcionais.
  const mine = (list: typeof EXERCISES) => {
    const gym = list.filter((e) => e.kind === 'gym');
    return (kind === 'gym' ? gym : [...list.filter((e) => e.kind === 'functional'), ...gym]).map((e) => e.name);
  };
  const query = sameName(typed);
  const byName = [...used, ...mine(EXERCISES)].filter((name) => sameName(name).includes(query));
  const seen = new Set<string>(exact ? [] : [query]);
  const found: string[] = [];
  for (const name of [...byName, ...mine(searchExercises({ text: typed }, MUSCLES))]) {
    const key = sameName(name);
    if (seen.has(key)) continue;
    seen.add(key);
    found.push(name);
    if (found.length === max) break;
  }
  return found;
}
