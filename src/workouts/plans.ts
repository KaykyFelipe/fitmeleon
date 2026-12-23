import type { Activity, WodFormat } from '@/profile/types';
import type { WorkoutModality } from '@/theme';
// Caminhos com extensão: os testes rodam no Node.
import { sameName } from './catalog.ts';
import { count } from './describe.ts';
import { newForm, type ManualModality, type WorkoutForm } from './form.ts';
import { madeSets, MAX_REPS, MAX_SETS, muscleTitle, newItem, newSession, type LiveSession } from './live.ts';

/** Fichas de treino, até sete de cada tipo (docs/especificacao.md, seção 3). Lógica pura, sem tela nem banco. */

/**
 * Um item da ficha. O que os números dizem muda com o tipo de treino:
 * - Musculação: séries e repetições de cada uma.
 * - Crossfit: `reps` é o total do WOD (no AMRAP e no EMOM, o de cada round), e 0 é "sem número".
 * - Casa: `reps` é o de cada round.
 * - Corrida: `sets` vezes `meters`, em metros.
 */
export type PlanExercise = { name: string; sets: number; reps: number; meters?: number };

/** Documento de `users/{uid}/plans`. A carga não fica na ficha: ela vem da última vez que a pessoa fez o exercício. */
export type Plan = {
  id: string;
  modality: WorkoutModality;
  /** Lugar na ordem do rodízio, de A a G. Não aparece: o nome é a pessoa que dá. */
  letter: string;
  name: string;
  exercises: PlanExercise[];
  /** Só no crossfit. */
  format: WodFormat | null;
  /** Só no treino em casa. */
  rounds: number | null;
};

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
export const MAX_PLAN_NAME = 40;
export const MAX_PLAN_EXERCISES = 20;
export const MAX_ROUNDS = 20;

/** Partes de uma corrida, com a distância e as vezes em que cada uma começa. */
export const RUN_STEPS: PlanExercise[] = [
  { name: 'Aquecimento', sets: 1, reps: 1, meters: 1000 },
  { name: 'Ritmo leve', sets: 1, reps: 1, meters: 5000 },
  { name: 'Ritmo forte', sets: 1, reps: 1, meters: 3000 },
  { name: 'Tiro', sets: 6, reps: 1, meters: 400 },
  { name: 'Caminhada', sets: 1, reps: 1, meters: 500 },
  { name: 'Desaquecimento', sets: 1, reps: 1, meters: 1000 },
];

export const byLetter = (plans: Plan[]) => [...plans].sort((a, b) => a.letter.localeCompare(b.letter) || a.id.localeCompare(b.id));

export const ofSport = (plans: Plan[], modality: WorkoutModality) => plans.filter((p) => p.modality === modality);

/** Primeiro lugar livre entre as fichas do mesmo tipo: apagar a primeira não muda a ordem das outras. */
export const freeLetter = (plans: Plan[]): string | null => LETTERS.find((l) => plans.every((p) => p.letter !== l)) ?? null;

/** A lista de treinos vem do mais novo para o mais antigo. */
export const lastDone = (plan: Plan, history: Activity[]): Activity | undefined => history.find((a) => a.planId === plan.id);

/** As fichas a partir da próxima da vez: a que vem depois da última feita. Sem nenhuma feita, começa na primeira. */
export function rotation(plans: Plan[], history: Activity[]): Plan[] {
  const sorted = byLetter(plans);
  const last = history.find((a) => sorted.some((p) => p.id === a.planId));
  const next = last ? (sorted.findIndex((p) => p.id === last.planId) + 1) % sorted.length : 0;
  return [...sorted.slice(next), ...sorted.slice(0, next)];
}

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "hoje", "ontem", "há 3 dias" */
export function daysAgo(date: Date, now: Date): string {
  const days = Math.max(0, Math.round((midnight(now) - midnight(date)) / 86_400_000));
  return days === 0 ? 'hoje' : days === 1 ? 'ontem' : `há ${days} dias`;
}

/** "400 m", "12 km", "1,5 km" */
export const distance = (meters: number) =>
  meters < 1000 ? `${meters} m` : `${(meters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;

export const totalMeters = (exercises: PlanExercise[]) => exercises.reduce((n, e) => n + e.sets * (e.meters ?? 0), 0);

/** O tamanho da ficha, no jeito de contar de cada treino. */
export function planSize({ modality, exercises, format, rounds }: Plan): string {
  switch (modality) {
    case 'gym':
      return count(exercises.length, 'exercício', 'exercícios');
    case 'run':
      return `${distance(totalMeters(exercises))} · ${exercises.length === 1 ? exercises[0].name.toLowerCase() : `${exercises.length} partes`}`;
    case 'crossfit':
      return [count(exercises.length, 'movimento', 'movimentos'), format !== 'Outro' && format].filter(Boolean).join(' · ');
    case 'home':
      return [rounds && count(rounds, 'round', 'rounds'), count(exercises.length, 'exercício', 'exercícios')].filter(Boolean).join(' · ');
  }
}

/** Linha de baixo da pasta: o tamanho e quando foi a última vez. Corrida vem do celular, sem dizer de qual ficha. */
export function planMeta(plan: Plan, history: Activity[], now: Date): string {
  const done = lastDone(plan, history);
  return plan.modality === 'run' ? planSize(plan) : `${planSize(plan)} · ${done ? daysAgo(done.startAt, now) : 'nova'}`;
}

/** O que está escrito no papel de um exercício: "4 × 10", "45 reps", "6 × 400 m". */
export function exerciseText(modality: WorkoutModality, { sets, reps, meters }: PlanExercise): string {
  if (modality === 'gym') return `${sets} × ${reps}`;
  if (modality === 'run') return `${sets > 1 ? `${sets} × ` : ''}${distance(meters ?? 0)}`;
  return reps > 0 ? count(reps, 'repetição', 'repetições') : '';
}

const clamp = (n: number, max: number, min = 1) => Math.min(max, Math.max(min, Math.round(n)));

export function newPlanExercise(name: string, modality: WorkoutModality = 'gym'): PlanExercise {
  if (modality === 'run') return { ...(RUN_STEPS.find((s) => s.name === name) ?? RUN_STEPS[1]), name };
  if (modality === 'gym') return { name: name.trim(), sets: 3, reps: 10 };
  return { name: name.trim(), sets: 1, reps: modality === 'home' ? 10 : 0 };
}

/** Exercícios de um treino já feito, na ordem, com o número de séries e as repetições da primeira. */
export function exercisesFrom(activity: Activity): PlanExercise[] {
  const found = new Map<string, PlanExercise>();
  for (const s of activity.sets) {
    const key = sameName(s.exercise);
    const e = found.get(key);
    if (e) e.sets = clamp(e.sets + 1, MAX_SETS);
    else found.set(key, { name: s.exercise, sets: 1, reps: clamp(s.reps, MAX_REPS) });
  }
  return [...found.values()].slice(0, MAX_PLAN_EXERCISES);
}

export const changeExercise = (list: PlanExercise[], i: number, patch: Partial<Pick<PlanExercise, 'sets' | 'reps'>>): PlanExercise[] =>
  list.map((e, j) => (j === i ? { ...e, sets: clamp(patch.sets ?? e.sets, MAX_SETS), reps: clamp(patch.reps ?? e.reps, MAX_REPS) } : e));

/** Repetições de um movimento do WOD. Vazio, ou zero, é "sem número". */
export const setTotal = (list: PlanExercise[], i: number, reps: number): PlanExercise[] =>
  list.map((e, j) => (j === i ? { ...e, reps: clamp(reps, 9999, 0) } : e));

/** Aumenta ou diminui a distância de uma parte da corrida: de 100 em 100 m até 1 km, depois de meio em meio. */
export const stepMeters = (list: PlanExercise[], i: number, up: boolean): PlanExercise[] =>
  list.map((e, j) => {
    if (j !== i) return e;
    const now = e.meters ?? 1000;
    const step = now < 1000 || (now === 1000 && !up) ? 100 : 500;
    return { ...e, meters: Math.min(50_000, Math.max(100, now + (up ? step : -step))) };
  });

export const moveUp = (list: PlanExercise[], i: number): PlanExercise[] =>
  i > 0 && i < list.length ? [...list.slice(0, i - 1), list[i], list[i - 1], ...list.slice(i + 1)] : list;

/** Nome para quem não escreveu nenhum: a distância na corrida e, no resto, os músculos ("Peito e tríceps"). */
export const suggestedName = (exercises: PlanExercise[], modality: WorkoutModality = 'gym'): string =>
  (modality === 'run' ? (exercises.length > 0 ? `Corrida de ${distance(totalMeters(exercises))}` : '') : muscleTitle(exercises.map((e) => e.name))).slice(0, MAX_PLAN_NAME);

/** Treino ao vivo montado pela ficha: o número de séries é dela, e a carga e as repetições são da última vez. Na primeira vez, as repetições são as da ficha. */
export const planSession = (plan: Plan, id: string, history: Activity[]): LiveSession => ({
  ...newSession(id),
  planId: plan.id,
  title: plan.name,
  items: plan.exercises.map((e) => newItem(e.name, history, e)),
});

/** O nome não basta para achar um exercício: a ficha pode ter o mesmo duas vezes. */
function keyed<T extends { name: string }>(list: T[]): Map<string, T> {
  const found = new Map<string, T>();
  for (const e of list) {
    let n = 0;
    while (found.has(`${sameName(e.name)} ${n}`)) n++;
    found.set(`${sameName(e.name)} ${n}`, e);
  }
  return found;
}

/** O que o treino teve de diferente da ficha. `left` são os novos que não cabem nela. */
export type PlanChanges = { order: boolean; added: PlanExercise[]; left: string[] };

/** Exercícios feitos hoje que a ficha não tem, com as séries e as repetições de hoje. */
function newOnes(plan: Plan, s: LiveSession): Map<string, PlanExercise> {
  const mine = keyed(plan.exercises);
  const found = new Map<string, PlanExercise>();
  for (const [key, item] of keyed(s.items)) {
    const made = madeSets(item);
    if (!mine.has(key) && made.length > 0) found.set(key, { name: item.name, sets: clamp(made.length, MAX_SETS), reps: clamp(made[0].reps, MAX_REPS) });
  }
  return found;
}

/** Tirar um exercício do treino não conta como mudança: vale só para o dia. */
export function planChanges(plan: Plan, s: LiveSession): PlanChanges {
  const mine = keyed(plan.exercises);
  const today = keyed(s.items);
  const fresh = [...newOnes(plan, s).values()];
  const room = Math.max(0, MAX_PLAN_EXERCISES - plan.exercises.length);
  return {
    order: [...today.keys()].filter((k) => mine.has(k)).join() !== [...mine.keys()].filter((k) => today.has(k)).join(),
    added: fresh.slice(0, room),
    left: fresh.slice(room).map((e) => e.name),
  };
}

/** Os exercícios da ficha com as mudanças que a pessoa aceitou. O que não está nos dois lugares entra depois de quem vinha antes dele; o novo que ficou no fim do treino vai para o fim. */
export function updatedExercises(plan: Plan, s: LiveSession, accept: { order: boolean; added: boolean }): PlanExercise[] {
  const mine = keyed(plan.exercises);
  const today = [...keyed(s.items).keys()];
  const fresh = [...newOnes(plan, s)].slice(0, Math.max(0, MAX_PLAN_EXERCISES - mine.size));
  const result = accept.order ? today.filter((k) => mine.has(k)) : [...mine.keys()];
  const place = (key: string, order: string[]) => {
    if (result.includes(key)) return;
    const before = order.slice(0, order.indexOf(key)).findLast((k) => result.includes(k));
    result.splice(before === undefined ? 0 : result.indexOf(before) + 1, 0, key);
  };
  for (const key of mine.keys()) place(key, [...mine.keys()]);
  const all = new Map([...mine, ...(accept.added ? fresh : [])]);
  for (const [key] of accept.added ? fresh : []) {
    if (today.slice(today.indexOf(key)).some((k) => result.includes(k))) place(key, today);
    else result.push(key);
  }
  return result.map((k) => all.get(k)!);
}

/**
 * Registro de WOD ou de treino em casa já preenchido pela ficha. No registro, as repetições são a soma do treino inteiro:
 * no AMRAP e no EMOM ela só se sabe no fim, e a pessoa completa.
 */
export const planForm = (plan: Plan, id: string, now: Date): WorkoutForm => ({
  ...newForm(plan.modality as ManualModality, id, now),
  planId: plan.id,
  title: plan.name,
  format: plan.format ?? 'For Time',
  rounds: plan.rounds ? String(plan.rounds) : '',
  moves: plan.exercises.map((e) => {
    const total = plan.format === 'AMRAP' || plan.format === 'EMOM' ? 0 : e.reps * (plan.rounds ?? 1);
    return { name: e.name, reps: total > 0 ? String(total) : '' };
  }),
});
