// Caminhos com extensão: os testes rodam no Node.
import { inOrder } from '../lib/format.ts';
import type { WorkoutModality } from '@/theme';
import { addDays, streak } from './stats.ts';
import type { Activity } from './types';

/** O que cada pessoa mostra no Ranking (`ranking/{uid}`). Nada de peso, passos ou batimentos. */
export type Rank = {
  days: number;
  record: number;
  /** O treino que ela mais fez nas últimas duas semanas: dá a cor do camaleão. */
  modality: WorkoutModality;
  /** Até quando a sequência continua viva sem um treino novo: o fim do dia seguinte ao último treino. */
  until: Date;
};
export type Ranked = Rank & { id: string; name: string };

const RECENT_DAYS = 14;

/** `null` quando não há sequência para mostrar. Todo mundo entra no Ranking sozinho, então o que veio de um app de saúde fica fora da conta. */
export function rankOf(all: Activity[], now: Date): Rank | null {
  const activities = all.filter((a) => !a.fromHealth);
  const { days, record } = streak(activities, now);
  if (days === 0) return null;
  const today = addDays(now, 0);
  const trained = activities.some((a) => a.startAt >= today && a.startAt < addDays(today, 1));
  const since = addDays(today, -RECENT_DAYS);
  const times = new Map<WorkoutModality, number>();
  for (const a of activities) if (a.startAt >= since && a.startAt < addDays(today, 1)) times.set(a.modality, (times.get(a.modality) ?? 0) + 1);
  const [modality] = [...times].sort((a, b) => b[1] - a[1])[0];
  return { days, record: Math.max(record, days), modality, until: addDays(today, trained ? 2 : 1) };
}

/** Do maior para o menor. No empate, fica na frente quem tem o maior recorde. */
export const byRank = (a: Ranked, b: Ranked): number => b.days - a.days || b.record - a.record || inOrder(a.id, b.id);

/** Tira quem está bloqueado e quem já perdeu a sequência. */
export const board = (all: Ranked[], hidden: Set<string>, now: Date): Ranked[] => all.filter((r) => !hidden.has(r.id) && r.until > now).sort(byRank);
