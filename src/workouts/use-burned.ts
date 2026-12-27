import { useHealthLink, useHealthWorkouts } from '@/lib/steps/store';
import type { Activity } from '@/profile/types';
import { useMyWeights } from '@/profile/weight-store';
import { formatNumber } from '@/lib/format';
import { burned, type Burned } from './calories';

/** `weight`: só falta a pessoa informar o peso. `null`: não há como saber. `undefined`: ainda lendo. */
export type Calories = Burned | 'weight' | null | undefined;

/** Calorias de um treino da própria pessoa. A conta é feita na hora, no aparelho, e não é salva nem vai para o post. */
export function useBurned(uid: string | undefined, activity: Activity | undefined): Calories {
  const measured = useHealthWorkouts(useHealthLink(uid));
  const weights = useMyWeights(uid);
  if (!activity) return undefined;
  const entries = weights.status === 'ready' ? (weights.value?.entries ?? []) : [];
  const found = burned(activity, measured, entries);
  if (found) return found;
  if (weights.status === 'loading') return undefined;
  return weights.status === 'ready' && entries.length === 0 && activity.durationS > 0 ? 'weight' : null;
}

/** "320", "≈ 280" ou um traço. */
export const kcalText = (c: Calories) => (c && c !== 'weight' ? `${c.estimated ? '≈ ' : ''}${formatNumber(c.kcal)}` : '–');
