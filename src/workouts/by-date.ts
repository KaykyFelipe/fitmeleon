import type { Activity } from '@/profile/types';
import type { WorkoutModality } from '@/theme';
// Caminhos com extensão: os testes rodam no Node.
import { addDays, MODALITY_ORDER, MONTHS, startOfWeek } from '../profile/stats.ts';
import { SPORT_IDS, type SportId } from './more-sports.ts';

/** A aba Atividades separada por data (docs/especificacao.md, seção 4). Lógica pura, no fuso do aparelho. */

type Slice = { modality: WorkoutModality; sport?: { id: SportId }; count: number };

export type DateGroup = {
  key: string;
  title: string;
  /** Um mês inteiro começa fechado: a lista não despeja tudo de uma vez. */
  month: boolean;
  activities: Activity[];
  durationS: number;
  /** Quantos treinos de cada tipo, na ordem do app. Os outros esportes vão um a um. */
  mix: Slice[];
};

function placeOf(at: Date, now: Date): Pick<DateGroup, 'key' | 'title' | 'month'> {
  const today = addDays(now, 0);
  const week = startOfWeek(now);
  if (at >= today) return { key: 'today', title: 'Hoje', month: false };
  if (at >= addDays(today, -1)) return { key: 'yesterday', title: 'Ontem', month: false };
  if (at >= week) return { key: 'week', title: 'Esta semana', month: false };
  if (at >= addDays(week, -7)) return { key: 'last-week', title: 'Semana passada', month: false };
  const year = at.getFullYear() === now.getFullYear() ? '' : ` de ${at.getFullYear()}`;
  return { key: `${at.getFullYear()}-${at.getMonth()}`, title: `${MONTHS[at.getMonth()]}${year}`, month: true };
}

/** Hoje, Ontem, Esta semana, Semana passada e, depois, mês a mês. Do mais novo ao mais antigo; parte sem treino não aparece. */
export function byDate(activities: Activity[], now: Date): DateGroup[] {
  const groups = new Map<string, DateGroup>();
  for (const a of [...activities].sort((x, y) => y.startAt.getTime() - x.startAt.getTime())) {
    const place = placeOf(a.startAt, now);
    let group = groups.get(place.key);
    if (!group) groups.set(place.key, (group = { ...place, activities: [], durationS: 0, mix: [] }));
    group.activities.push(a);
    group.durationS += a.durationS;
  }
  return [...groups.values()].map((g) => ({
    ...g,
    mix: [
      ...MODALITY_ORDER.filter((m) => m !== 'sport').map((modality): Slice => ({ modality, count: g.activities.filter((a) => a.modality === modality).length })),
      ...SPORT_IDS.map((id): Slice => ({ modality: 'sport', sport: { id }, count: g.activities.filter((a) => a.sport?.id === id).length })),
    ].filter((m) => m.count > 0),
  }));
}

/** Começam abertas as partes recentes ou, sem nenhuma, o mês mais novo. */
export const openAtFirst = (groups: DateGroup[]): string[] => {
  const near = groups.filter((g) => !g.month).map((g) => g.key);
  return near.length > 0 ? near : groups.slice(0, 1).map((g) => g.key);
};
