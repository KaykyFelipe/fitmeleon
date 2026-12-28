import type { Activity } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { inOrder } from '../lib/format.ts';
import { CARDIO, EQUIPMENT, EXERCISES, findExercise, matches, sameName, type Equipment, type Exercise } from './catalog.ts';
import { MUSCLE_IDS, type Muscle } from './muscles.ts';

export type Kind = 'gym' | 'moves';
/** Na musculação, o que se escolhe: exercícios ou aparelhos de cardio. */
export type Shelf = 'lifts' | 'cardio';
/** Dentro de um filtro vale qualquer um dos escolhidos: peito ou tríceps. Entre os filtros, os dois juntos. */
export type Filter = { text: string; muscles: Muscle[]; equipment: Equipment[] };
export type Section = { title: string; names: string[] };

export const NO_FILTER: Filter = { text: '', muscles: [], equipment: [] };

/** Quantos dos já usados vêm no alto. */
const RECENT = 6;

/** Em ordem alfabética uma vez só, pelos nomes já sem acento: `localeCompare` em centenas de nomes trava o Android por segundos. */
const SORTED = EXERCISES.map((e) => [sameName(e.name), e] as const).sort(([a], [b]) => inOrder(a, b)).map(([, e]) => e);

/** Na musculação, só o que se registra com carga. No WOD e em casa vale tudo. */
const pool = (kind: Kind) => SORTED.filter((e) => kind === 'moves' || e.kind === 'gym');

const wordsOf = (text: string) => sameName(text).split(' ').filter(Boolean);
const says = (words: string[], text: string) => words.every((w) => sameName(text).includes(w));

const passes = (e: Exercise, { text, muscles, equipment }: Filter) =>
  (muscles.length === 0 || muscles.includes(e.primary)) &&
  (equipment.length === 0 || equipment.includes(e.equipment)) &&
  matches(e, text);

/** A lista de escolha: no alto, o que a pessoa fez por último, até o que ela inventou; depois o catálogo, em ordem alfabética. */
export function sectionsFor(kind: Kind, filter: Filter, history: Activity[]): Section[] {
  const found = pool(kind).filter((e) => passes(e, filter));
  // Com busca, o nome mais curto vem antes: "supino" mostra o reto e o declinado antes do "com halteres juntos".
  if (filter.text.trim()) found.sort((a, b) => a.name.split(' ').length - b.name.split(' ').length);
  const open = filter.muscles.length === 0 && filter.equipment.length === 0;
  const used = new Map<string, string>();
  for (const a of history)
    for (const written of kind === 'gym' ? a.sets.map((s) => s.exercise) : a.moves.map((m) => m.name)) {
      const known = findExercise(written);
      const name = known?.name ?? written.trim();
      // O que a pessoa escreveu não tem músculo nem equipamento: só aparece sem filtro.
      if (name && (known ? found.includes(known) : open && says(wordsOf(filter.text), name))) used.set(sameName(name), used.get(sameName(name)) ?? name);
    }
  const recent = [...used.values()].slice(0, RECENT);
  const rest = found.filter((e) => !recent.includes(e.name));
  const names = (list: Exercise[]) => list.map((e) => e.name);
  const all: Section[] =
    kind === 'gym'
      ? [{ title: recent.length > 0 ? 'Todos os outros' : 'Todos', names: names(rest) }]
      : [
          { title: 'Funcionais', names: names(rest.filter((e) => e.kind === 'functional')) },
          { title: 'Da musculação', names: names(rest.filter((e) => e.kind === 'gym')) },
        ];
  return [{ title: 'Você já fez', names: recent }, ...all].filter((s) => s.names.length > 0);
}

/** Os aparelhos de cardio, sem título: são poucos e já vêm na ordem. */
export const cardioFor = (text: string): Section[] => [{ title: '', names: CARDIO.filter((e) => matches(e, text)).map((e) => e.name) }].filter((s) => s.names.length > 0);

/** Quantos exercícios cada músculo teria com o resto do filtro como está. */
export function musclesFor(kind: Kind, filter: Filter): { muscle: Muscle; many: number }[] {
  const list = pool(kind).filter((e) => passes(e, { ...filter, muscles: [] }));
  return MUSCLE_IDS.map((muscle) => ({ muscle, many: list.filter((e) => e.primary === muscle).length }));
}

/** O mesmo para os equipamentos. Os que o tipo de treino nunca usa ficam de fora. */
export function equipmentFor(kind: Kind, filter: Filter): { equipment: Equipment; many: number }[] {
  const all = pool(kind);
  const list = all.filter((e) => passes(e, { ...filter, equipment: [] }));
  return EQUIPMENT.filter((q) => all.some((e) => e.equipment === q)).map((equipment) => ({ equipment, many: list.filter((e) => e.equipment === equipment).length }));
}

/** "Fazer na polia", para trocar sem abrir o editor. */
export const DO_WITH: Record<Equipment, string> = {
  Barra: 'Fazer com barra', Halteres: 'Fazer com halteres', Polia: 'Fazer na polia', Máquina: 'Fazer na máquina', Smith: 'Fazer no Smith', Kettlebell: 'Fazer com kettlebell',
  Elástico: 'Fazer com elástico', 'Peso do corpo': 'Fazer sem carga', Outros: 'Fazer de outro jeito',
};
