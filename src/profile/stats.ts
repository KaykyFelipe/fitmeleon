import type { WorkoutModality } from '@/theme';
import type { SportData } from '@/workouts/more-sports';
// Caminho com extensão: os testes rodam no Node.
import { countSeries } from '../workouts/combos.ts';
import { footMeters } from '../workouts/run-kinds.ts';
import { formatNumber } from '../lib/format.ts';
import type { Activity } from './types';

/**
 * Contas do Resumo (docs/especificacao.md, seção 4), no fuso do aparelho.
 * Todas recebem `now` para dar para testar.
 */

export const WEEKS = 12;
export const MODALITY_ORDER: WorkoutModality[] = ['run', 'gym', 'crossfit', 'home', 'sport'];

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const startOfDay = (d: Date) => addDays(d, 0);
const dayKey = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

/** Segunda-feira, à meia-noite. */
export const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

const volumeKg = (a: Activity) => a.sets.reduce((sum, s) => sum + s.reps * s.weightKg, 0);
const total = (list: Activity[], pick: (a: Activity) => number) => list.reduce((sum, a) => sum + pick(a), 0);

const decimal = (n: number) => formatNumber(n, 1);
const integer = (n: number) => formatNumber(Math.round(n));

export function formatHours(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}min`;
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
}

function inWeek(activities: Activity[], modality: WorkoutModality, monday: Date): Activity[] {
  const next = addDays(monday, 7);
  return activities.filter((a) => a.modality === modality && a.startAt >= monday && a.startAt < next);
}

/** Os três números do card Esta semana. */
export function weekNumbers(activities: Activity[], modality: WorkoutModality, now: Date): { label: string; value: string }[] {
  const week = inWeek(activities, modality, startOfWeek(now));
  const time = { label: 'Tempo', value: formatHours(total(week, (a) => a.durationS)) };
  switch (modality) {
    case 'run':
      return [
        { label: 'Distância', value: `${decimal(total(week, footMeters) / 1000)} km` },
        time,
        { label: 'Elevação', value: `${integer(total(week, (a) => a.run?.elevationM ?? 0))} m` },
      ];
    case 'gym':
      return [
        { label: 'Volume', value: `${decimal(total(week, volumeKg) / 1000)} t` },
        time,
        { label: 'Séries', value: integer(total(week, (a) => countSeries(a.sets))) },
      ];
    case 'crossfit':
      return [
        { label: 'WODs', value: integer(week.length) },
        time,
        { label: 'Recordes', value: integer(week.filter((a) => a.wod?.record).length) },
      ];
    case 'home':
      return [
        { label: 'Treinos', value: integer(week.length) },
        time,
        { label: 'Calorias', value: integer(total(week, (a) => a.calories ?? 0)) },
      ];
    case 'sport':
      return [
        { label: 'Vezes', value: integer(week.length) },
        time,
        { label: 'Esportes', value: integer(new Set(week.map((a) => a.sport?.id)).size) },
      ];
  }
}

export const CHART: Record<WorkoutModality, { unit: string; measure: (list: Activity[]) => number }> = {
  run: { unit: 'km', measure: (l) => total(l, footMeters) / 1000 },
  gym: { unit: 't', measure: (l) => total(l, volumeKg) / 1000 },
  crossfit: { unit: 'WODs', measure: (l) => l.length },
  home: { unit: 'min', measure: (l) => total(l, (a) => a.durationS) / 60 },
  sport: { unit: 'min', measure: (l) => total(l, (a) => a.durationS) / 60 },
};

export type ChartData = {
  values: number[];
  /** Topo da escala: um número redondo e par, para a linha do meio também ser redonda. */
  top: number;
  unit: string;
  /** Nome do mês embaixo da primeira semana que começa nele. */
  months: { index: number; label: string }[];
};

/** Os 12 pontos do gráfico, da semana mais antiga até a atual. */
export function chartData(activities: Activity[], modality: WorkoutModality, now: Date): ChartData {
  const { unit, measure } = CHART[modality];
  const current = startOfWeek(now);
  const mondays = Array.from({ length: WEEKS }, (_, i) => addDays(current, (i - WEEKS + 1) * 7));
  const values = mondays.map((monday) => measure(inWeek(activities, modality, monday)));
  const months: ChartData['months'] = [];
  mondays.forEach((monday, index) => {
    if (index > 0 && monday.getMonth() === mondays[index - 1].getMonth()) return;
    // Um mês que só aparece na primeira semana ficaria em cima do seguinte.
    if (months.length > 0 && index - months[months.length - 1].index < 2) months.pop();
    months.push({ index, label: MONTHS[monday.getMonth()].slice(0, 3).toUpperCase() });
  });
  return { values, top: niceTop(Math.max(...values)), unit, months };
}

export function niceTop(max: number): number {
  if (max <= 2) return 2;
  const power = 10 ** Math.floor(Math.log10(max));
  // 30 e 50 dividem bem ao meio; 3 e 5, não (não existe meio WOD).
  const steps = power >= 10 ? [1, 2, 3, 4, 5, 6, 8] : [1, 2, 4, 6, 8];
  for (const step of steps) if (max <= step * power) return step * power;
  return 10 * power;
}

export const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

/** `days`: dias seguidos com treino, até hoje. `record`: a maior série que a pessoa já fez. */
export type Streak = { days: number; record: number };

/** O dia de hoje ainda sem treino não quebra a contagem. */
export function streak(activities: Activity[], now: Date): Streak {
  const days = new Set(activities.map((a) => dayKey(a.startAt)));

  const countBack = (from: Date) => {
    let cursor = days.has(dayKey(from)) ? from : addDays(from, -1);
    let count = 0;
    while (days.has(dayKey(cursor))) {
      count += 1;
      cursor = addDays(cursor, -1);
    }
    return count;
  };

  let record = 0;
  for (const a of activities) {
    // Conta só a partir do último dia de cada série de dias.
    if (days.has(dayKey(addDays(a.startAt, 1)))) continue;
    record = Math.max(record, countBack(startOfDay(a.startAt)));
  }
  return { days: countBack(startOfDay(now)), record };
}

/** O último treino de hoje: é ele que dá a cor do dia ao app. */
export function lastToday(activities: Activity[], now: Date): Activity | null {
  const today = dayKey(now);
  let last: Activity | null = null;
  for (const a of activities) if (dayKey(a.startAt) === today && (!last || a.startAt > last.startAt)) last = a;
  return last;
}

export type DayCell = { day: number; modality: WorkoutModality | null; /** Nos outros esportes, qual foi: dá a cor e o nome. */ sport?: SportData; today: boolean; future: boolean };

/** Quantos dias seguidos pedirem, a partir de `first`. Com dois treinos no dia, vale o mais longo. */
function dayCells(activities: Activity[], first: Date, count: number, now: Date): DayCell[] {
  const longest = new Map<number, Activity>();
  for (const a of activities) {
    const key = dayKey(a.startAt);
    const other = longest.get(key);
    if (!other || a.durationS > other.durationS) longest.set(key, a);
  }
  const today = dayKey(now);
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(first, i);
    const key = dayKey(date);
    const best = longest.get(key);
    return { day: date.getDate(), modality: best?.modality ?? null, ...(best?.sport && { sport: best.sport }), today: key === today, future: key > today };
  });
}

/** Grade do mês, de segunda a domingo; `null` são os espaços antes do dia 1. */
export function monthGrid(activities: Activity[], year: number, month: number, now: Date): (DayCell | null)[] {
  const first = new Date(year, month, 1);
  const blanks = (first.getDay() + 6) % 7;
  return [...Array<null>(blanks).fill(null), ...dayCells(activities, first, new Date(year, month + 1, 0).getDate(), now)];
}

/** Os sete dias desta semana, de segunda a domingo. */
export const weekGrid = (activities: Activity[], now: Date) => dayCells(activities, startOfWeek(now), 7, now);
