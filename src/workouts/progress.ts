// Caminhos diretos: os testes rodam no Node, que não conhece o atalho `@/`.
import { findExercise, sameName } from './catalog.ts';
import type { Activity, WorkoutSet } from '@/profile/types';

/** Evolução de um exercício: o que a pessoa fez em cada treino, os recordes e os números do gráfico. */

/** Um treino visto por um exercício só. */
export type Session = { id: string; at: Date; sets: WorkoutSet[] };
export type Metric = 'load' | 'oneRm' | 'volume' | 'reps' | 'total';
export type Point = { session: Session; value: number; /** Maior que tudo o que veio antes. A primeira vez não conta. */ record: boolean };
export type Trained = { id: string; name: string; sessions: Session[] };

/** Quantos treinos cabem no gráfico sem apertar os pontos. */
export const MAX_POINTS = 12;
/** Acima disso, a conta do 1RM erra demais. */
const MAX_ONE_RM_REPS = 12;

export const METRICS: Record<Metric, { label: string; unit: string; best: string }> = {
  load: { label: 'Carga', unit: 'kg', best: 'Maior carga' },
  oneRm: { label: '1RM estimado', unit: 'kg', best: 'Maior 1RM estimado' },
  volume: { label: 'Volume', unit: 'kg', best: 'Maior volume' },
  reps: { label: 'Repetições', unit: 'rep.', best: 'Mais repetições em uma série' },
  total: { label: 'Total', unit: 'rep.', best: 'Mais repetições em um treino' },
};

/** O mesmo exercício tem sempre o mesmo código, esteja ele no catálogo ou escrito pela pessoa. */
export const exerciseId = (name: string) => findExercise(name)?.id ?? sameName(name).replace(/ /g, '-');

/** Exercícios já treinados: primeiro os do treino mais novo, na ordem em que foram feitos. As sessões vão da mais antiga à mais nova. */
export function trained(activities: Activity[]): Trained[] {
  const found = new Map<string, Trained>();
  for (const a of [...activities].sort((x, y) => y.startAt.getTime() - x.startAt.getTime()))
    for (const set of a.sets) {
      const id = exerciseId(set.exercise);
      let item = found.get(id);
      if (!item) found.set(id, (item = { id, name: findExercise(set.exercise)?.name ?? set.exercise.trim(), sessions: [] }));
      if (item.sessions[0]?.id === a.id) item.sessions[0].sets.push(set);
      else item.sessions.unshift({ id: a.id, at: a.startAt, sets: [set] });
    }
  return [...found.values()];
}

/** Carga que a pessoa talvez levante uma vez só, pela fórmula de Epley, de meio em meio quilo. `null` quando a série não serve para a conta. */
export function oneRm({ weightKg, reps }: Pick<WorkoutSet, 'weightKg' | 'reps'>): number | null {
  if (weightKg <= 0 || reps < 1 || reps > MAX_ONE_RM_REPS) return null;
  return reps === 1 ? weightKg : Math.round(weightKg * (1 + reps / 30) * 2) / 2;
}

const setValue = (metric: Metric, s: WorkoutSet): number =>
  metric === 'load' ? s.weightKg : metric === 'oneRm' ? (oneRm(s) ?? 0) : metric === 'volume' ? s.weightKg * s.reps : s.reps;

const valueOf = (metric: Metric, { sets }: Session): number => {
  const values = sets.map((s) => setValue(metric, s));
  return metric === 'volume' || metric === 'total' ? values.reduce((sum, v) => sum + v, 0) : Math.max(0, ...values);
};

/** A série que deu o número do treino. Volume e total são do treino inteiro, então não têm uma. */
export function bestSet(metric: Metric, { sets }: Session): WorkoutSet | null {
  if (metric === 'volume' || metric === 'total') return null;
  return sets.reduce<WorkoutSet | null>((best, s) => {
    const gain = best ? setValue(metric, s) - setValue(metric, best) : 1;
    return gain > 0 || (gain === 0 && best && s.reps > best.reps) ? s : best;
  }, null);
}

/** Todos os treinos com número nessa medida, do mais antigo ao mais novo. */
export function pointsOf(metric: Metric, sessions: Session[]): Point[] {
  let best = 0;
  return sessions.flatMap((session) => {
    const value = valueOf(metric, session);
    if (value <= 0) return [];
    const record = best > 0 && value > best;
    best = Math.max(best, value);
    return [{ session, value, record }];
  });
}

/** Com carga, as medidas são de peso. Sem carga nenhuma, como na barra fixa, são de repetições. */
export function metricsOf(sessions: Session[]): Metric[] {
  const all: Metric[] = sessions.some((s) => s.sets.some((x) => x.weightKg > 0)) ? ['load', 'oneRm', 'volume'] : ['reps', 'total'];
  return all.filter((m) => pointsOf(m, sessions).length > 0);
}

/** O melhor número da história. No empate, vale a primeira vez. */
export const bestPoint = (points: Point[]): Point | undefined =>
  points.reduce<Point | undefined>((best, p) => (!best || p.value > best.value ? p : best), undefined);

/** Linhas do gráfico em números redondos, da menor para a maior. Não começa em zero: a mudança de carga é pequena perto da carga. `whole`: só números inteiros, para repetições. */
export function scaleOf(values: number[], whole = false): number[] {
  const [min, max] = [Math.min(...values), Math.max(...values)];
  const rough = Math.max((max - min || max * 0.2 || 1) / 2, whole ? 1 : 0);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((n) => n >= rough - 1e-9 && !(whole && n % 1)) ?? 10 * power;
  let low = Math.floor(min / step + 1e-9);
  let high = Math.ceil(max / step - 1e-9);
  if (low === high) [low, high] = [Math.max(0, low - 1), high + 1];
  return Array.from({ length: high - low + 1 }, (_, i) => Math.round((low + i) * step * 1000) / 1000);
}

/** Quantos treinos de uma ficha entram no gráfico dela. */
export const PLAN_POINTS = 6;

export type PlanProgress = {
  /** Do mais antigo ao mais novo: carga total do treino ou, sem carga nenhuma, o total de repetições. */
  workouts: { id: string; at: Date; value: number }[];
  /** `rep.` só quando nenhum destes treinos teve carga. */
  unit: 'kg' | 'rep.';
  /** Quanto o último mudou em relação ao primeiro destes treinos, em porcentagem. `null` com menos de dois. */
  change: number | null;
  /** Na ordem da ficha: a maior carga no primeiro e no último destes treinos em que o exercício apareceu. Sem carga, a maior série. `from` é `null` quando só apareceu uma vez. */
  exercises: { name: string; unit: 'kg' | 'rep.'; from: number | null; to: number }[];
};

/** Evolução de uma ficha de musculação, pelos últimos treinos feitos com ela. */
export function planProgress(plan: { id: string; exercises: { name: string }[] }, activities: Activity[]): PlanProgress {
  const done = activities
    .filter((a) => a.planId === plan.id && a.sets.length > 0)
    .sort((a, b) => b.startAt.getTime() - a.startAt.getTime())
    .slice(0, PLAN_POINTS)
    .reverse();
  const sum = (a: Activity, value: (s: WorkoutSet) => number) => a.sets.reduce((n, s) => n + value(s), 0);
  const loaded = done.some((a) => a.sets.some((s) => s.weightKg > 0));
  const workouts = done.map((a) => ({ id: a.id, at: a.startAt, value: Math.round(sum(a, (s) => (loaded ? s.weightKg * s.reps : s.reps))) }));
  // Um treino sem carga no meio dos outros não serve de começo para a conta.
  const [first, last] = [workouts[0], workouts[workouts.length - 1]];
  const change = workouts.length > 1 && first.value > 0 ? Math.round((last.value / first.value - 1) * 100) : null;

  const seen = new Set<string>();
  const exercises = plan.exercises.flatMap(({ name }) => {
    const id = exerciseId(name);
    if (seen.has(id)) return [];
    seen.add(id);
    const times = done.map((a) => a.sets.filter((s) => exerciseId(s.exercise) === id)).filter((sets) => sets.length > 0);
    if (times.length === 0) return [];
    const heavy = times.some((sets) => sets.some((s) => s.weightKg > 0));
    const best = (sets: WorkoutSet[]) => Math.max(...sets.map((s) => (heavy ? s.weightKg : s.reps)));
    return [{ name, unit: heavy ? ('kg' as const) : ('rep.' as const), from: times.length > 1 ? best(times[0]) : null, to: best(times[times.length - 1]) }];
  });
  return { workouts, unit: loaded || done.length === 0 ? 'kg' : 'rep.', change, exercises };
}
