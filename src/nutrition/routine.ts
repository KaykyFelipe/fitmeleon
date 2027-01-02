/** A rotina da pessoa: que refeições ela faz e a que horas. Vem do cadastro e muda em Meus dados. Lógica pura, com testes em routine.test.ts. */

export type MealKind = 'cafe' | 'lanche' | 'pre_treino' | 'almoco' | 'pos_treino' | 'jantar' | 'ceia';
export const MEAL_KINDS: Record<MealKind, { name: string; time: string }> = {
  cafe: { name: 'Café da manhã', time: '07:00' },
  almoco: { name: 'Almoço', time: '12:30' },
  lanche: { name: 'Lanche', time: '16:00' },
  pre_treino: { name: 'Pré-treino', time: '17:30' },
  pos_treino: { name: 'Pós-treino', time: '19:00' },
  jantar: { name: 'Jantar', time: '20:00' },
  ceia: { name: 'Ceia', time: '22:00' },
};
export const isKind = (v: unknown): v is MealKind => typeof v === 'string' && Object.hasOwn(MEAL_KINDS, v);
export const isTime = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

export type Planned = { kind: MealKind; name: string; time: string };
export const MAX_ROUTINE = 8;
export const MAX_NAME = 24;

const preset = (kind: MealKind, over: Partial<Planned> = {}): Planned => ({ kind, ...MEAL_KINDS[kind], ...over });
/** O que o app sugere ao adicionar uma refeição. */
export const PRESETS: Planned[] = [
  preset('cafe'), preset('lanche', { name: 'Lanche da manhã', time: '10:00' }), preset('almoco'), preset('lanche', { name: 'Lanche da tarde' }),
  preset('pre_treino'), preset('pos_treino'), preset('jantar'), preset('ceia'),
];
/** Como a rotina começa no cadastro: as refeições mais comuns. */
export const USUAL_ROUTINE: Planned[] = [0, 1, 2, 3, 6].map((i) => PRESETS[i]!);

const early = (x: { time: string }) => x.time < '12:00';
/** A mesma refeição do dia. Há dois lanches: o da manhã e o da tarde. */
export const sameMeal = (a: Planned, b: Planned) => a.kind === b.kind && (a.kind !== 'lanche' || early(a) === early(b));
/** O que ainda falta no dia. */
export const missingMeals = (have: Planned[]) => PRESETS.filter((p) => !have.some((x) => sameMeal(x, p)));
/** Uma refeição com nome próprio. A hora diz de que tipo ela é, e é isso que decide as comidas. */
export const namedMeal = (name: string, time: string): Planned => ({
  kind: time < '10:00' ? 'cafe' : time < '11:30' ? 'lanche' : time < '15:00' ? 'almoco' : time < '18:30' ? 'lanche' : time < '22:00' ? 'jantar' : 'ceia', name: name.trim(), time,
});

export const sortRoutine = (list: Planned[]) => [...list].sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
/** Quem se cadastrou antes dos horários só disse os tipos. */
export function routineFrom(kinds: unknown[]): Planned[] {
  const known = [...new Set(kinds.filter(isKind))];
  return sortRoutine((known.length ? known : (['cafe', 'almoco', 'jantar'] as MealKind[])).map((k) => preset(k)));
}
/** A rotina guardada, conferida. `kinds`: a resposta do cadastro antigo. */
export function toRoutine(saved: unknown, kinds: unknown): Planned[] {
  const list = (Array.isArray(saved) ? saved : []).flatMap((x: Partial<Planned> | null) => {
    const name = typeof x?.name === 'string' ? x.name.trim().slice(0, MAX_NAME) : '';
    return x && isKind(x.kind) && isTime(x.time) && name ? [{ kind: x.kind, name, time: x.time }] : [];
  });
  return list.length ? sortRoutine(list).slice(0, MAX_ROUTINE) : routineFrom(Array.isArray(kinds) ? kinds : []);
}
/** A rotina que as refeições da dieta formam, no formato em que é guardada. */
export const plannedOf = (meals: Planned[]): Planned[] => toRoutine(meals, []);
export const sameRoutine = (a: Planned[], b: Planned[]) => a.length === b.length && a.every((x, i) => x.kind === b[i]!.kind && x.name === b[i]!.name && x.time === b[i]!.time);
/** Uma mudança: sem `from`, é nova; sem `to`, saiu. */
export type Move = { from: Planned | null; to: Planned | null };
export function moved(list: Planned[], { from, to }: Move): Planned[] {
  const at = from ? list.findIndex((x) => x.kind === from.kind && x.name === from.name && x.time === from.time) : -1;
  const rest = list.filter((_, i) => i !== at);
  const next = to ? [...rest, to] : rest;
  return next.length && next.length <= MAX_ROUTINE ? sortRoutine(next) : list;
}
