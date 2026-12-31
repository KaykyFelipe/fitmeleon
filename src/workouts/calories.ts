import type { HealthWorkout } from '@/lib/health';
import type { Activity, Cardio } from '@/profile/types';
import type { Weight } from '@/profile/weight';
// Caminhos com extensão: os testes rodam no Node.
import { caloriesDuring } from '../lib/steps/daily.ts';
import { inOrder } from '../lib/format.ts';
import { cardioSeconds } from './cardio.ts';
import { findExercise } from './catalog.ts';
import { sportMet } from './more-sports.ts';
import { kindOf, kmh, type RunKind } from './run-kinds.ts';

/**
 * Calorias de um treino (docs/especificacao.md, seção 3). Lógica pura.
 * A conta aproximada segue o 2024 Adult Compendium of Physical Activities: gasto (MET) × peso em quilos × horas, menos o que o corpo gastaria em repouso.
 * É o mesmo que o relógio chama de calorias ativas: só o que o treino gastou a mais.
 */

/** Gasto por velocidade, em km/h. No meio de dois pontos, a conta liga um ao outro. */
type Curve = [speed: number, met: number][];
/** O corpo em repouso. A tabela já vem com ele somado, e ele sai da conta. */
const REST = 1;
const RUN: Curve = [[5, 3.3], [6.6, 6.5], [7.3, 7.8], [8.2, 8.5], [9.1, 9], [9.9, 9.3], [10.8, 10.5], [11.3, 11], [12.1, 11.8], [12.9, 12], [13.8, 12.5], [14.5, 13], [16.1, 14.8], [17.7, 16.8], [19.3, 18.5]];
const WALK: Curve = [[0, REST], [2.5, 2.3], [3.5, 2.8], [4, 3], [5, 3.8], [6, 4.8], [6.8, 5.5], [7.6, 7], [8.4, 8.5]];
const RIDE: Curve = [[0, REST], [8.9, 3.5], [15.1, 5.8], [17.6, 6.8], [20.8, 8], [24, 10], [28, 12], [32.2, 16.8]];
/** Musculação com séries de 8 a 15, WOD, e circuito com o peso do corpo. */
const GYM = 3.5;
const WOD = 7.5;
const HOME = 5;
/** A tabela não dá velocidade para trilha: são o passo lento e o normal. */
const HIKE: Curve = [[0, REST], [1, 3.8], [3, 5.3]];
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

/** Gasto de quem anda, corre ou pedala nessa velocidade, em km/h, com o repouso. */
function moveMet(kind: RunKind, speed: number): number {
  if (kind === 'ride') return along(RIDE, speed);
  const walking = along(WALK, speed);
  if (kind === 'walk' || speed < RUN[0][0]) return kind === 'hike' ? Math.max(walking, along(HIKE, speed)) : walking;
  return Math.max(walking, along(kind === 'hike' ? HIKE : RUN, speed));
}

/** Gasto de cada metro nesse ritmo, sem o repouso (MET × segundos). Quem para não anda metros, e a espera não soma nada. */
export const meterCost = (kind: RunKind, speed: number) => ((moveMet(kind, speed) - REST) * 3.6) / speed;

function metOf(a: Activity): number {
  if (a.modality === 'gym') return GYM;
  if (a.modality === 'crossfit') return WOD;
  if (a.modality === 'home') return HOME;
  if (a.sport) return sportMet(a.sport);
  const kind = kindOf(a);
  // Gravada pelo app: a conta já foi feita trecho a trecho.
  if (a.run?.active) return a.run.active + REST;
  // As gravadas até 30/12/2026 somavam o tempo em pé. Na caminhada, a distância e o ritmo médio acertam mais.
  if (a.run?.met && kind !== 'walk') return a.run.met;
  const meters = a.run?.distanceM ?? 0;
  // Sem distância, vale um ritmo tranquilo.
  const speed = meters > 0 ? kmh(meters, a.durationS) : { walk: 5, hike: 3, ride: 17.6, run: 8.2, trail: 8.2 }[kind];
  return moveMet(kind, speed);
}

function cardioMet({ exercise, durationS, distanceM }: Cardio): number {
  const machine = MACHINES[findExercise(exercise)?.id ?? ''];
  if (machine) return machine;
  const speed = distanceM && durationS > 0 ? kmh(distanceM, durationS) : BRISK;
  return along(speed < JOG ? WALK : RUN, speed);
}

/** Gasto vezes segundos, sem o repouso. O tempo de cardio usa o gasto do aparelho, e o resto do treino, o da musculação. */
const effort = (a: Activity): number =>
  Math.max(0, metOf(a) - REST) * Math.max(0, a.durationS - cardioSeconds(a)) + (a.cardio ?? []).reduce((sum, c) => sum + (cardioMet(c) - REST) * c.durationS, 0);

/** Quilocalorias de um gasto (MET × segundos). */
export const kcalOf = (metSeconds: number, weightKg: number) => (metSeconds * weightKg) / 3600;

/** Gasto de um treino comum de cada tipo, ainda sem dado nenhum dele. A corrida vale o mesmo ritmo tranquilo de quem não anotou a distância. */
const USUAL = { gym: GYM, crossfit: WOD, home: HOME, run: moveMet('run', 8.2) } as const;
export const usualKcal = (modality: keyof typeof USUAL, minutes: number, weightKg: number) => kcalOf((USUAL[modality] - REST) * minutes * 60, weightKg);

/** Conta aproximada, de dez em dez: mais precisão que isso seria falsa. A gravada pelo app vai de um em um e mostra o mesmo número que a pessoa viu correndo. */
export function estimate(a: Activity, weightKg: number) {
  const step = a.run?.active || a.run?.met ? 1 : 10;
  return Math.round(kcalOf(effort(a), weightKg) / step) * step;
}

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
