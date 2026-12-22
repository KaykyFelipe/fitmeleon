import type { Activity } from '@/profile/types';
import { EXERCISES, sameName } from './catalog';

/** Até quatro sugestões enquanto a pessoa digita: primeiro o que ela já usou, depois o catálogo. */
export function suggestions(kind: 'gym' | 'moves', typed: string, activities: Activity[]): string[] {
  const used = activities.flatMap((a) => (kind === 'gym' ? a.sets.map((s) => s.exercise) : a.moves.map((m) => m.name)));
  // No WOD e em casa valem também os exercícios de academia, depois dos funcionais.
  const functional = EXERCISES.filter((e) => e.kind === 'functional');
  const gym = EXERCISES.filter((e) => e.kind === 'gym');
  const known = (kind === 'gym' ? gym : [...functional, ...gym]).map((e) => e.name);
  const query = sameName(typed);
  const seen = new Set<string>([query]);
  const found: string[] = [];
  for (const name of [...used, ...known]) {
    const key = sameName(name);
    if (seen.has(key) || !key.includes(query)) continue;
    seen.add(key);
    found.push(name);
    if (found.length === 4) break;
  }
  return found;
}
