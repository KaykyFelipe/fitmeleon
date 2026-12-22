import type { Activity } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { sameName } from './catalog.ts';
import { count } from './describe.ts';
import { MAX_REPS, MAX_SETS, muscleTitle, newItem, newSession, type LiveSession } from './live.ts';

/** Fichas de treino, A a G (docs/especificacao.md, seção 3). Lógica pura, sem tela nem banco. */

export type PlanExercise = { name: string; sets: number; reps: number };

/** Documento de `users/{uid}/plans`. A carga não fica na ficha: ela vem da última vez que a pessoa fez o exercício. */
export type Plan = { id: string; letter: string; name: string; exercises: PlanExercise[] };

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
export const MAX_PLAN_NAME = 40;
export const MAX_PLAN_EXERCISES = 20;

export const byLetter = (plans: Plan[]) => [...plans].sort((a, b) => a.letter.localeCompare(b.letter) || a.id.localeCompare(b.id));

/** Primeira letra livre: apagar a A não muda o nome da B, e a próxima ficha nova volta a ser a A. */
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

/** Linha de baixo da pasta. A próxima diz isso em texto, porque luz sozinha não basta. */
export function planMeta(plan: Plan, history: Activity[], now: Date, next = false): string {
  const done = lastDone(plan, history);
  return [next && 'Próxima', count(plan.exercises.length, 'exercício', 'exercícios'), done ? daysAgo(done.startAt, now) : 'nova'].filter(Boolean).join(' · ');
}

const clamp = (n: number, max: number) => Math.min(max, Math.max(1, Math.round(n)));

export const newPlanExercise = (name: string): PlanExercise => ({ name: name.trim(), sets: 3, reps: 10 });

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

export const moveUp = (list: PlanExercise[], i: number): PlanExercise[] =>
  i > 0 && i < list.length ? [...list.slice(0, i - 1), list[i], list[i - 1], ...list.slice(i + 1)] : list;

/** Nome pelos músculos, para quem não escreveu nenhum: "Peito e tríceps". */
export const suggestedName = (exercises: PlanExercise[]): string => muscleTitle(exercises.map((e) => e.name)).slice(0, MAX_PLAN_NAME);

/** Treino ao vivo montado pela ficha: séries e repetições dela, carga da última vez. */
export const planSession = (plan: Plan, id: string, history: Activity[]): LiveSession => ({
  ...newSession(id),
  planId: plan.id,
  title: plan.name,
  items: plan.exercises.map((e) => ({ ...newItem(e.name, history), target: e.sets, reps: e.reps })),
});
