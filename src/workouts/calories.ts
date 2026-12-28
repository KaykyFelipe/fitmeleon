import type { HealthWorkout } from '@/lib/health';
import type { Activity, Cardio } from '@/profile/types';
import type { Weight } from '@/profile/weight';
// Caminhos com extensão: os testes rodam no Node.
import { caloriesDuring } from '../lib/steps/daily.ts';
import { inOrder } from '../lib/format.ts';
import { cardioSeconds } from './cardio.ts';
import { findExercise } from './catalog.ts';
import { kindOf, kmh } from './run-kinds.ts';

/**
 * Calorias de um treino (docs/especificacao.md, seção 3). Lógica pura.
 * A conta aproximada segue o 2024 Adult Compendium of Physical Activities: gasto (MET) × peso em quilos × horas.
 */

/** Gasto por velocidade, em km/h. No meio de dois pontos, a conta liga um ao outro. */
type Curve = [speed: number, met: number][];
const RUN: Curve = [[5, 3.3], [6.6, 6.5], [7.3, 7.8], [8.2, 8.5], [9.1, 9], [9.9, 9.3], [10.8, 10.5], [11.3, 11], [12.1, 11.8], [12.9, 12], [13.8, 12.5], [14.5, 13], [16.1, 14.8], [17.7, 16.8], [19.3, 18.5]];
const WALK: Curve = [[2.5, 2.3], [3.5, 2.8], [4, 3], [5, 3.8], [6, 4.8], [6.8, 5.5], [7.6, 7], [8.4, 8.5]];
const RIDE: Curve = [[8.9, 3.5], [15.1, 5.8], [17.6, 6.8], [20.8, 8], [24, 10], [28, 12], [32.2, 16.8]];
/** Musculação com séries de 8 a 15, WOD, circuito com o peso do corpo e trilha em passo normal. */
const GYM = 3.5;
const WOD = 7.5;
const HOME = 5;
const HIKE = 5.3;
/** Aparelhos em esforço moderado, pelo código do exercício. A escada só tem um valor na tabela. */
const MACHINES: Record<string, number> = { 'bicicleta-ergometrica': 6.8, eliptico: 5, remo: 5, escada: 9.3 };
/** Na esteira sem distância, uma caminhada rápida. Daqui para cima, em km/h, é corrida. */
const BRISK = 6;
const JOG = 7;

function along(curve: Curve, speed: number): number {
  const next = curve.findIndex(([s]) => s >= speed);
  if (next <= 0) return curve[next === 0 ? 0 : curve.length - 1][1];
  const [[s0, m0], [s1, m1]] = [curve[next - 1], curve[next]];
  return m0 + ((speed - s0) / (s1 - s0)) * (m1 - m0);
}

function metOf(a: Activity): number {
  if (a.modality === 'gym') return GYM;
  if (a.modality === 'crossfit') return WOD;
  if (a.modality === 'home') return HOME;
  const kind = kindOf(a);
  const meters = a.run?.distanceM ?? 0;
  if (kind === 'hike') return HIKE;
  // Sem distância, vale um ritmo tranquilo.
  const speed = meters > 0 ? kmh(meters, a.durationS) : kind === 'walk' ? 5 : kind === 'ride' ? 17.6 : 8.2;
  return along(kind === 'walk' ? WALK : kind === 'ride' ? RIDE : RUN, speed);
}

function cardioMet({ exercise, durationS, distanceM }: Cardio): number {
  const machine = MACHINES[findExercise(exercise)?.id ?? ''];
  if (machine) return machine;
  const speed = distanceM && durationS > 0 ? kmh(distanceM, durationS) : BRISK;
  return along(speed < JOG ? WALK : RUN, speed);
}

/** Gasto vezes segundos. O tempo de cardio usa o gasto do aparelho, e o resto do treino, o da musculação. */
const effort = (a: Activity): number =>
  metOf(a) * Math.max(0, a.durationS - cardioSeconds(a)) + (a.cardio ?? []).reduce((sum, c) => sum + cardioMet(c) * c.durationS, 0);

/** Conta aproximada, de dez em dez: mais precisão que isso seria falsa. */
export const estimate = (a: Activity, weightKg: number) => Math.round((effort(a) * weightKg) / 3600 / 10) * 10;

const two = (n: number) => String(n).padStart(2, '0');

/** O peso da época do treino: o último registrado até aquele dia ou, antes de todos, o primeiro. */
export function weightAt(entries: Weight[], day: Date): number | null {
  const id = `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`;
  const sorted = [...entries].sort((a, b) => inOrder(a.day, b.day));
  return (sorted.findLast((w) => w.day <= id) ?? sorted[0])?.weightKg ?? null;
}

/** `estimated`: é a conta aproximada, e a tela mostra com "≈". */
export type Burned = { kcal: number; estimated: boolean };

/** Primeiro o que a pessoa informou, depois o que o relógio mediu na mesma hora e, por fim, a conta pelo peso. `null` quando falta o peso ou o tempo. */
export function burned(a: Activity, measured: HealthWorkout[], entries: Weight[]): Burned | null {
  const known = a.calories ?? caloriesDuring(a, measured);
  if (known !== null) return { kcal: Math.round(known), estimated: false };
  const weightKg = weightAt(entries, a.startAt);
  if (weightKg === null || a.durationS <= 0) return null;
  const kcal = estimate(a, weightKg);
  return kcal > 0 ? { kcal, estimated: true } : null;
}
