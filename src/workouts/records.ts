import type { Activity, WorkoutSet } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { findExercise } from './catalog.ts';
import { exerciseId } from './progress.ts';

/** Recordes de um treino de musculação, contra tudo o que a pessoa fez antes dele. Lógica pura. */

export type SetRecord = {
  exercise: string;
  /** `load`: nunca tinha usado tanto peso. `reps`: já tinha usado esse peso, mas nunca por tantas repetições. */
  kind: 'load' | 'reps';
  weightKg: number;
  reps: number;
  /** Quanto passou da marca anterior: quilos ou repetições. */
  gain: number;
};

const heavier = (a: WorkoutSet, b: WorkoutSet) => b.weightKg - a.weightKg || b.reps - a.reps;

/** No máximo um de cada tipo por exercício, na ordem do treino. A primeira vez em um exercício não conta. */
export function recordsOf(workout: Activity, all: Activity[]): SetRecord[] {
  const before = new Map<string, WorkoutSet[]>();
  for (const a of all) {
    if (a.id === workout.id || a.startAt >= workout.startAt) continue;
    for (const s of a.sets) {
      const id = exerciseId(s.exercise);
      const list = before.get(id);
      if (list) list.push(s);
      else before.set(id, [s]);
    }
  }
  const found: SetRecord[] = [];
  for (const id of new Set(workout.sets.map((s) => exerciseId(s.exercise)))) {
    const old = before.get(id);
    if (!old) continue;
    const sets = workout.sets.filter((s) => exerciseId(s.exercise) === id && s.reps > 0).sort(heavier);
    const top = Math.max(...old.map((s) => s.weightKg));
    const exercise = findExercise(sets[0]?.exercise ?? '')?.name ?? sets[0]?.exercise.trim();
    const [best] = sets;
    if (best && top > 0 && best.weightKg > top) found.push({ exercise, kind: 'load', weightKg: best.weightKg, reps: best.reps, gain: Math.round((best.weightKg - top) * 100) / 100 });
    // A série mais pesada que passou de todas com o mesmo peso ou mais.
    for (const s of sets) {
      const same = old.filter((o) => o.weightKg >= s.weightKg);
      const most = Math.max(0, ...same.map((o) => o.reps));
      if (most === 0 || s.reps <= most) continue;
      found.push({ exercise, kind: 'reps', weightKg: s.weightKg, reps: s.reps, gain: s.reps - most });
      break;
    }
  }
  return found;
}
