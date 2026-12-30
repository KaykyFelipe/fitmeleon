import type { HealthWorkout } from '@/lib/health';
import type { Activity } from '@/profile/types';
// Caminho com extensão: os testes rodam no Node.
import { addDays } from '../../profile/stats.ts';

/** Contas dos passos e das calorias do dia (docs/especificacao.md, seção 3). Lógica pura, no fuso do aparelho. */

/** Da meia-noite até a meia-noite seguinte, sem passar de agora. */
export function dayRange(day: Date, now: Date): { from: Date; to: Date } {
  const from = addDays(day, 0);
  const next = addDays(day, 1);
  return { from, to: next < now ? next : now };
}

/** O contador do aparelho só guarda os últimos dias. Antes disso, o zero dele não é um zero de verdade. */
export const phoneKeeps = (from: Date, now: Date, days: number) => from >= addDays(now, 1 - days);

type Span = { start: number; end: number };
const span = (startAt: Date, durationS: number): Span => ({ start: startAt.getTime(), end: startAt.getTime() + durationS * 1000 });
const shared = (a: Span, b: Span) => Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));

/** Calorias que o relógio ou outro app gravou durante um treino. O mesmo treino gravado por dois apps conta uma vez só, e de uma gravação bem mais longa que o treino entra só a parte dele. */
export function caloriesDuring(activity: Pick<Activity, 'startAt' | 'durationS'>, workouts: HealthWorkout[]): number | null {
  const own = span(activity.startAt, activity.durationS);
  const taken: Span[] = [];
  let sum = 0;
  const found = workouts
    .map((w) => ({ at: span(w.startAt, w.durationS), calories: w.calories }))
    // Metade dentro do treino, para não pegar a caminhada até a academia.
    .filter(({ at }) => shared(at, own) > 0 && (shared(at, own) >= (at.end - at.start) / 2 || shared(at, own) >= (own.end - own.start) / 2))
    .sort((a, b) => shared(b.at, own) - shared(a.at, own));
  for (const { at, calories } of found) {
    if (taken.some((t) => shared(t, at) > 0.2 * Math.min(t.end - t.start, at.end - at.start))) continue;
    taken.push(at);
    const part = shared(at, own) / (at.end - at.start);
    sum += part < 0.5 ? calories * part : calories;
  }
  return taken.length > 0 ? Math.round(sum) : null;
}
