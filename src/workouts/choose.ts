import type { Activity } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { EXERCISES, findExercise, sameName, searchExercises, variantsOf, type Equipment, type Exercise } from './catalog.ts';
import { suggestions } from './exercises.ts';
import { MUSCLES, type Muscle } from './muscles.ts';

/** Um exercício para escolher, com cada equipamento em que dá para fazer. Escrito pela pessoa, ele só tem o nome. */
export type Choice = { key: string; names: string[]; first: string };
export type Kind = 'gym' | 'moves';

const inKind = (kind: Kind, e: Exercise) => kind === 'moves' || e.kind === 'gym' || e.equipment === 'Peso do corpo';

/**
 * A lista de escolha, com as variações de um exercício em um cartão só. Sem músculo nem busca, vem primeiro o que a pessoa já usou.
 * `first` é a variação que o cartão mostra: a que foi encontrada, ou a que ela mais usou por último.
 */
export function choices(kind: Kind, { text = '', muscle = null, equipment = null }: { text?: string; muscle?: Muscle | null; equipment?: Equipment | null }, history: Activity[]): Choice[] {
  const wanted = (e: Exercise) => (kind === 'moves' ? e.kind === 'functional' : e.kind === 'gym');
  const found: string[] =
    muscle || equipment
      ? searchExercises({ text, muscle, equipment }, MUSCLES)
          .filter((e) => (!muscle || e.primary === muscle) && (kind === 'moves' || e.kind === 'gym'))
          .sort((a, b) => Number(wanted(b)) - Number(wanted(a)))
          .map((e) => e.name)
      : suggestions(kind, text, history, { max: EXERCISES.length, exact: true });
  const used = history.flatMap((a) => [...a.sets.map((s) => s.exercise), ...a.moves.map((m) => m.name)]).map(sameName);
  const seen = new Set<string>();
  const list: Choice[] = [];
  for (const name of found) {
    const known = findExercise(name);
    const all = known ? variantsOf(known.name).filter((e) => inKind(kind, e)) : [];
    const names = all.length > 1 ? all.map((e) => e.name) : [known?.name ?? name];
    const key = sameName(names[0]);
    if (seen.has(key)) continue;
    seen.add(key);
    const matches = names.filter((n) => found.includes(n));
    const last = used.find((u) => matches.some((n) => sameName(n) === u));
    list.push({ key, names, first: matches.find((n) => sameName(n) === last) ?? matches[0] ?? names[0] });
  }
  return list;
}

/** Os equipamentos que aparecem para um músculo, na ordem do catálogo. */
export const equipmentFor = (kind: Kind, muscle: Muscle | null, order: readonly Equipment[]): Equipment[] =>
  order.filter((q) => EXERCISES.some((e) => e.equipment === q && (!muscle || e.primary === muscle) && (kind === 'moves' || e.kind === 'gym')));

/** "Fazer na polia", para trocar sem abrir o editor. */
export const DO_WITH: Record<Equipment, string> = {
  Barra: 'Fazer com barra', Halteres: 'Fazer com halteres', Polia: 'Fazer na polia', Máquina: 'Fazer na máquina', 'Peso do corpo': 'Fazer sem carga', Outros: 'Fazer de outro jeito',
};
