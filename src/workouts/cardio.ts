import type { Activity, Cardio, WorkoutSet } from '@/profile/types';
// Caminhos com extensão: os testes rodam no Node.
import { formatNumber } from '../lib/format.ts';
import { findExercise, sameName } from './catalog.ts';

/** Cardio dentro da musculação (docs/especificacao.md, seção 3): tempo no lugar de séries e carga. Lógica pura. */

/** Em minutos. */
export const CARDIO_MINUTES = { min: 1, max: 180, start: 10 };
/** Em metros. Zero é "livre". */
export const CARDIO_METERS = { step: 500, max: 50_000 };

export const clampMinutes = (n: number) => Math.min(CARDIO_MINUTES.max, Math.max(CARDIO_MINUTES.min, Math.round(n)));

/** Os minutos da roda, de um em um. */
export const MINUTE_CHOICES = Array.from({ length: CARDIO_MINUTES.max }, (_, i) => i + CARDIO_MINUTES.min);

/** "12 min" */
export const minutesText = (seconds: number) => `${formatNumber(Math.max(1, Math.round(seconds / 60)))} min`;

/** "2 km", "1,25 km" */
export const kmLabel = (meters: number) => `${formatNumber(meters / 1000, 2)} km`;

/** "12 min · 2 km" */
export const cardioLine = ({ durationS, distanceM }: Pick<Cardio, 'durationS' | 'distanceM'>): string =>
  [minutesText(durationS), distanceM !== null && distanceM > 0 && kmLabel(distanceM)].filter(Boolean).join(' · ');

export const cardioSeconds = (a: Pick<Activity, 'cardio'>): number => (a.cardio ?? []).reduce((sum, c) => sum + c.durationS, 0);

const same = (a: string, b: string) => (findExercise(a)?.id ?? sameName(a)) === (findExercise(b)?.id ?? sameName(b));

/** A última vez neste aparelho. A lista vem da mais nova para a mais antiga. */
export function lastCardio(history: Activity[], name: string): { at: Date; cardio: Cardio } | null {
  for (const a of history) {
    const cardio = a.cardio?.findLast((c) => same(c.exercise, name));
    if (cardio) return { at: a.startAt, cardio };
  }
  return null;
}

/** Um pedaço do treino, na ordem em que foi feito: as séries seguidas de um exercício ou um cardio. */
export type Part = { name: string; sets: WorkoutSet[]; joined?: boolean; cardio?: Cardio };

export function partsOf({ sets, cardio = [] }: Pick<Activity, 'sets' | 'cardio'>): Part[] {
  const parts: Part[] = [];
  const left = [...cardio];
  const put = (until: number) => {
    while (left.length > 0 && left[0].at <= until) {
      const c = left.shift()!;
      parts.push({ name: c.exercise, sets: [], cardio: c });
    }
  };
  sets.forEach((s, i) => {
    put(i);
    const last = parts[parts.length - 1];
    if (last && !last.cardio && last.name === s.exercise) last.sets.push(s);
    else parts.push({ name: s.exercise, sets: [s], joined: s.joined });
  });
  put(Infinity);
  return parts;
}
