import type { Activity } from '@/profile/types';
import type { PlanModality } from '@/theme';
// Caminhos com extensão: os testes rodam no Node.
import { addDays, formatHours } from '../profile/stats.ts';
import { formatNumber } from '../lib/format.ts';
import type { Burned } from './calories.ts';
import { volumeKg } from './describe.ts';
import { footMeters, isRide, kmh, rideMeters } from './run-kinds.ts';

/** O dia da aba Treinos: o nome dele e os três círculos (docs/especificacao.md, seção 3). Lógica pura, no fuso do aparelho. */

const two = (n: number) => String(n).padStart(2, '0');
export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Quantos dias `day` ficou para trás. */
export const daysBetween = (day: Date, now: Date) => Math.round((addDays(now, 0).getTime() - addDays(day, 0).getTime()) / 86_400_000);

/** Hoje, Ontem, Anteontem e, depois, 19/12. Em outro ano, 19/12/25. */
export function dayName(day: Date, now: Date): string {
  const near = ['Hoje', 'Ontem', 'Anteontem'][daysBetween(day, now)];
  if (near) return near;
  const date = `${two(day.getDate())}/${two(day.getMonth() + 1)}`;
  return day.getFullYear() === now.getFullYear() ? date : `${date}/${two(day.getFullYear() % 100)}`;
}

export const onDay = (activities: Activity[], day: Date) => activities.filter((a) => sameDay(a.startAt, day));

type Kind = 'calories' | 'load' | 'time' | 'distance' | 'pace' | 'ride' | 'speed' | 'reps' | 'rounds';

const KINDS: Record<PlanModality, [Kind, Kind, Kind]> = {
  gym: ['calories', 'load', 'time'],
  run: ['calories', 'distance', 'pace'],
  crossfit: ['calories', 'time', 'reps'],
  home: ['calories', 'rounds', 'time'],
};
/** Na área de Corrida, o dia que só teve pedalada mostra a pedalada. Com treino a pé no mesmo dia, valem os quilômetros a pé. */
const RIDING: [Kind, Kind, Kind] = ['calories', 'ride', 'speed'];
const LABELS: Record<Kind, string> = {
  calories: 'Calorias', load: 'Carga', time: 'Tempo', distance: 'Distância', pace: 'Ritmo', ride: 'Distância', speed: 'Velocidade', reps: 'Repetições', rounds: 'Rounds',
};

type Pick<T> = (item: T) => number | null | undefined;
const sum = <T>(list: T[], pick: Pick<T>) => list.reduce((n, item) => n + (pick(item) ?? 0), 0);
/** Soma só o que foi informado; `null` quando ninguém informou, para não mostrar um zero que não é verdade. */
const known = <T>(list: T[], pick: Pick<T>) => (list.some((item) => typeof pick(item) === 'number') ? sum(list, pick) : null);

/** Quanto um treino gastou. `null` quando não há como saber. */
type Burn = (a: Activity) => Burned | null;
const informed: Burn = (a) => (typeof a.calories === 'number' ? { kcal: a.calories, estimated: false } : null);

function measure(kind: Kind, list: Activity[], burn: Burn): number | null {
  switch (kind) {
    case 'calories':
      return known(list, (a) => burn(a)?.kcal);
    case 'load':
      return sum(list, volumeKg);
    case 'time':
      return sum(list, (a) => a.durationS);
    case 'distance':
      return sum(list, footMeters);
    case 'pace': {
      const runs = list.filter((a) => footMeters(a) > 0 && a.durationS > 0);
      return runs.length > 0 ? sum(runs, (a) => a.durationS) / (sum(runs, footMeters) / 1000) : null;
    }
    case 'ride':
      return sum(list, rideMeters);
    case 'speed': {
      const rides = list.filter((a) => rideMeters(a) > 0 && a.durationS > 0);
      return rides.length > 0 ? kmh(sum(rides, rideMeters), sum(rides, (a) => a.durationS)) : null;
    }
    case 'reps':
      return list.length === 0 ? 0 : known(list.flatMap((a) => a.moves), (m) => m.reps);
    case 'rounds':
      return list.length === 0 ? 0 : known(list, (a) => a.rounds);
  }
}

const integer = (n: number) => formatNumber(Math.round(n));
const decimal = (n: number) => formatNumber(n, 1);

function write(kind: Kind, n: number): [value: string, unit: string] {
  switch (kind) {
    case 'calories':
      return [integer(n), 'kcal'];
    case 'load':
      return n >= 1000 ? [decimal(n / 1000), 't'] : [integer(n), 'kg'];
    case 'time':
      return n < 3600 ? [integer(n / 60), 'min'] : [formatHours(n), ''];
    case 'distance':
    case 'ride':
      return [decimal(n / 1000), 'km'];
    case 'speed':
      return [decimal(n), 'km/h'];
    case 'pace': {
      const total = Math.round(n);
      return [`${Math.floor(total / 60)}:${two(total % 60)}`, '/km'];
    }
    case 'reps':
      return [integer(n), 'reps'];
    case 'rounds':
      return [integer(n), n === 1 ? 'round' : 'rounds'];
  }
}

export type Disc = {
  label: string;
  /** `null` quando o app não tem o número: nada foi informado. */
  value: string | null;
  unit: string;
  /** Quanto o dia chegou do melhor dia dos últimos 30, de 0 a 1. */
  share: number;
  /** O número, ou parte dele, saiu da conta aproximada das calorias. Ele já vem com "≈". */
  estimated: boolean;
};

/** Contra quantos dias, contando o próprio, o dia é comparado. */
export const BEST_OF = 30;

/** Os três círculos de um dia. A lista já vem só com os treinos daquele tipo. Sem `burn`, só contam as calorias informadas. */
export function dayDiscs(activities: Activity[], modality: PlanModality, day: Date, burn = informed): Disc[] {
  const byDay = Array.from({ length: BEST_OF }, (_, i) => onDay(activities, addDays(day, -i)));
  const riding = byDay[0].length > 0 && byDay[0].every(isRide);
  return (riding ? RIDING : KINDS[modality]).map((kind) => {
    const [n, ...others] = byDay.map((list) => measure(kind, list, burn));
    const [value, unit] = n === null ? [null, write(kind, 0)[1]] : write(kind, n);
    const all = [n, ...others].filter((x): x is number => x !== null && x > 0);
    // No ritmo, menos é melhor.
    const share = !n || all.length === 0 ? 0 : kind === 'pace' ? Math.min(...all) / n : n / Math.max(...all);
    const estimated = kind === 'calories' && byDay[0].some((a) => burn(a)?.estimated);
    return { label: LABELS[kind], value: estimated ? `≈ ${value}` : value, unit, share, estimated };
  });
}
