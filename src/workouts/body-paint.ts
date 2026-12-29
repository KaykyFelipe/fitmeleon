import type { Activity } from '../profile/types.ts';
import type { WorkoutModality } from '../theme/modalities.ts';
import { findExercise } from './catalog.ts';
import type { Muscle } from './muscles.ts';
import { isRide } from './run-kinds.ts';

/** Cores do corpo no treino ao vivo e no resumo do fim: cada músculo fica da cor da modalidade que mais trabalhou ele. */

export const PAINT_DAYS = 7;

export type Paint = {
  modality: WorkoutModality;
  /** Força da cor, de 0 a 1. */
  level: number;
  /** O que a pessoa fez, para mostrar: séries (academia), metros (corrida) ou treinos (WOD e casa). */
  done: number;
  last: Date;
};

/** Quanto já deixa a cor cheia. São medidas de desenho, não uma meta de treino. */
const FULL: Record<WorkoutModality, number> = { gym: 12, run: 12_000, crossfit: 2, home: 2, sport: 2 };
const HELPER = 0.5;
const RUN: [Muscle, number][] = [['quads', 1], ['calves', 1], ['hamstrings', 1], ['glutes', HELPER]];
/** Três quilômetros de bicicleta contam como um a pé, e quem mais empurra o pedal são as coxas e os glúteos. */
const RIDE: [Muscle, number][] = [['quads', 1 / 3], ['glutes', 1 / 3], ['hamstrings', HELPER / 3], ['calves', HELPER / 3]];

/** `effort` conta o ajudante pela metade e dá a força da cor; `done` é o que aparece no texto. */
type Work = { effort: number; done: number };

type Worked = Pick<Activity, 'modality' | 'run' | 'sets' | 'moves' | 'cardio'>;

/** Músculos usados numa atividade. Exercício fora do catálogo não pinta nada. */
export function worked(a: Worked): Map<Muscle, Work> {
  const total = new Map<Muscle, Work>();
  const add = (m: Muscle, done: number, share: number) => {
    const old = total.get(m) ?? { effort: 0, done: 0 };
    total.set(m, { effort: old.effort + done * share, done: old.done + done });
  };
  const once = (m: Muscle, share: number) => total.set(m, { effort: Math.max(total.get(m)?.effort ?? 0, share), done: 1 });
  if (a.modality === 'run') {
    for (const [m, share] of isRide(a) ? RIDE : RUN) add(m, a.run?.distanceM ?? 0, share);
  } else if (a.modality === 'gym') {
    for (const s of a.sets) {
      const e = findExercise(s.exercise);
      // Drop-set é a mesma série.
      if (!e || s.drop) continue;
      add(e.primary, 1, 1);
      e.secondary.forEach((m) => add(m, 1, HELPER));
    }
    // Um cardio pinta como uma série.
    for (const c of a.cardio ?? []) {
      const e = findExercise(c.exercise);
      if (!e) continue;
      add(e.primary, 1, 1);
      e.secondary.forEach((m) => add(m, 1, HELPER));
    }
  } else {
    // No WOD e em casa não há séries: conta uma vez por treino, com o maior papel do músculo.
    for (const move of a.moves) {
      const e = findExercise(move.name);
      if (!e) continue;
      once(e.primary, 1);
      e.secondary.forEach((m) => once(m, HELPER));
    }
  }
  return total;
}

/** Um treino só, para o corpo pintado dele: o músculo que mais trabalhou fica com a cor cheia, e os outros, em proporção. */
export function workoutPaint(a: Worked): Map<Muscle, number> {
  const all = [...worked(a)].filter(([, w]) => w.effort > 0);
  const top = Math.max(...all.map(([, w]) => w.effort));
  return new Map(all.map(([m, w]) => [m, 0.3 + (0.7 * w.effort) / top]));
}

export function bodyPaint(activities: Activity[], now: Date): Map<Muscle, Paint> {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (PAINT_DAYS - 1));
  const sums = new Map<Muscle, Map<WorkoutModality, Work & { last: Date }>>();
  for (const a of activities) {
    if (a.startAt < from || a.startAt > now) continue;
    for (const [m, w] of worked(a)) {
      if (w.effort <= 0) continue;
      const byModality = sums.get(m) ?? new Map();
      sums.set(m, byModality);
      const old = byModality.get(a.modality);
      byModality.set(a.modality, {
        effort: (old?.effort ?? 0) + w.effort,
        done: (old?.done ?? 0) + w.done,
        last: old && old.last > a.startAt ? old.last : a.startAt,
      });
    }
  }
  const paint = new Map<Muscle, Paint>();
  for (const [m, byModality] of sums)
    for (const [modality, s] of byModality) {
      const level = Math.min(1, s.effort / FULL[modality]);
      const best = paint.get(m);
      if (!best || level > best.level) paint.set(m, { modality, level, done: s.done, last: s.last });
    }
  return paint;
}

export type Day = { date: Date; parts: { modality: WorkoutModality; seconds: number }[] };

/** Tempo de treino por dia, do mais antigo até hoje, e o total dos 7 dias anteriores para comparar. */
export function lastDays(activities: Activity[], now: Date): { days: Day[]; seconds: number; before: number } {
  const dayAt = (ago: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - ago);
  const days = Array.from({ length: PAINT_DAYS }, (_, i): Day => ({ date: dayAt(PAINT_DAYS - 1 - i), parts: [] }));
  const oldest = dayAt(2 * PAINT_DAYS - 1);
  let seconds = 0;
  let before = 0;
  for (const a of activities) {
    if (a.startAt > now || a.startAt < oldest) continue;
    if (a.startAt < days[0].date) {
      before += a.durationS;
      continue;
    }
    seconds += a.durationS;
    const day = days.findLast((d) => d.date <= a.startAt);
    const part = day?.parts.find((p) => p.modality === a.modality);
    if (part) part.seconds += a.durationS;
    else day?.parts.push({ modality: a.modality, seconds: a.durationS });
  }
  return { days, seconds, before };
}
