import type { WorkoutModality } from '@/theme';
// Caminhos diretos: os testes rodam no Node, que não conhece o atalho `@/`.
import { findExercise } from '../workouts/catalog.ts';
import { kg } from '../workouts/describe.ts';
import type { Muscle } from '../workouts/muscles.ts';
import { METRICS, metricsOf, pointsOf, trained } from '../workouts/progress.ts';
import { footMeters, kindOf, rideMeters, RUN_KIND_ORDER, RUN_KINDS, type RunKind } from '../workouts/run-kinds.ts';
import { SPORTS } from '../workouts/sports.ts';
import { formatNumber } from '../lib/format.ts';
import { addDays, CHART, formatHours, niceTop, startOfWeek } from './stats.ts';
import type { Activity } from './types';

/** Contas da aba Evolução (docs/especificacao.md, seção 3), no fuso do aparelho. Todas recebem `now` para dar para testar. */

export type PeriodId = '4s' | '12s' | '12m';
export const PERIODS: { value: PeriodId; label: string; versus: string; history: string }[] = [
  { value: '4s', label: '4 semanas', versus: 'sobre as 4 anteriores', history: '8 semanas' },
  { value: '12s', label: '12 semanas', versus: 'sobre as 12 anteriores', history: '24 semanas' },
  { value: '12m', label: '12 meses', versus: 'sobre os 12 anteriores', history: '24 meses' },
];

/** De `from`, inclusive, até `to`, exclusive. */
export type Span = { from: Date; to: Date };
export type Period = Span & {
  id: PeriodId;
  /** As 12 colunas do gráfico: semanas ou meses. Em 4 semanas, as 8 primeiras são de antes do período e dão o contexto. */
  columns: Span[];
  /** Um ponto do peso: dia, semana ou mês. */
  points: Span[];
  /** O mesmo trecho, um período antes. Para no mesmo dia da semana (ou do mês) que hoje: a semana pela metade não perde para uma inteira. */
  before: Span;
  /** Até quando pode ter sido o primeiro treino para a comparação ser justa. */
  needsBy: Date;
};

const isIn = ({ from, to }: Span) => (a: Activity) => a.startAt >= from && a.startAt < to;
const steps = (count: number, at: (i: number) => Date): Span[] => Array.from({ length: count }, (_, i) => ({ from: at(i), to: at(i + 1) }));
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86_400_000);

/** As semanas vão de segunda a domingo e os meses são os do calendário, como no resto do app. */
export function periodOf(id: PeriodId, now: Date): Period {
  const to = addDays(now, 1);
  if (id === '12m') {
    const month = (i: number) => new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    const columns = steps(12, month);
    return {
      id, from: month(0), to, columns, points: columns,
      before: { from: month(-12), to: new Date(now.getFullYear() - 1, now.getMonth(), now.getDate() + 1) },
      needsBy: month(-11),
    };
  }
  const weeks = id === '4s' ? 4 : 12;
  const monday = startOfWeek(now);
  const from = addDays(monday, -(weeks - 1) * 7);
  const columns = steps(12, (i) => addDays(monday, (i - 11) * 7));
  return {
    id, from, to, columns,
    points: id === '4s' ? steps(daysBetween(from, to), (i) => addDays(from, i)) : columns,
    before: { from: addDays(from, -weeks * 7), to: addDays(to, -weeks * 7) },
    needsBy: addDays(from, -(weeks - 1) * 7),
  };
}

/** Só o que aconteceu no período. */
export const within = (activities: Activity[], span: Span) => activities.filter(isIn(span));

/** Em quantos dias diferentes a pessoa treinou. */
export const daysIn = (activities: Activity[], span: Span) => new Set(within(activities, span).map((a) => a.startAt.toDateString())).size;

/** Modalidades treinadas no trecho, na ordem fixa do app. */
export const usedIn = (activities: Activity[], span: Span) => {
  const list = within(activities, span);
  return SPORTS.filter((m) => list.some((a) => a.modality === m));
};

/** De baixo para cima na coluna. O roxo e o azul ficam longe um do outro: são os dois que mais se confundem para quem não vê todas as cores. */
const STACK: WorkoutModality[] = ['gym', 'crossfit', 'run', 'home', 'sport'];

export type Bar = Span & {
  value: number;
  parts: { modality: WorkoutModality; value: number }[];
  /** De antes do período escolhido: aparece apagada. */
  old: boolean;
};
export type Bars = {
  bars: Bar[];
  /** Só do período escolhido. */
  total: number;
  /** O mesmo trecho, um período antes. `null` quando o histórico ainda não cobre os dois. */
  before: number | null;
  /** Média por semana, até hoje. Quem começou no meio do período conta a partir do primeiro treino. */
  perWeek: number;
  top: number;
  /** Unidade do eixo. */
  unit: string;
  format: (value: number) => string;
};

const decimal = (n: number) => formatNumber(n, 1);
/** 90 minutos viram "1h30"; as outras medidas são o número com a unidade. */
const formatOf = (modality: WorkoutModality | null) => (value: number) => {
  if (modality === null) return formatHours(value * 3600);
  if (modality === 'home' || modality === 'sport') return formatHours(value * 60);
  if (modality === 'crossfit') return `${decimal(value)} ${value === 1 ? 'WOD' : 'WODs'}`;
  return `${modality === 'gym' ? formatNumber(Math.round(value)) : decimal(value)} ${CHART[modality].unit}`;
};

/** Colunas do gráfico. Sem modalidade, é o tempo de todas, em horas; com uma, é a medida dela. */
export function barsOf(activities: Activity[], period: Period, modality: WorkoutModality | null): Bars {
  const mine = modality === null ? activities : activities.filter((a) => a.modality === modality);
  // Quem só pedala vê os quilômetros da bicicleta, que ficam fora da soma da corrida.
  const rides = modality === 'run' && !mine.some((a) => footMeters(a) > 0);
  const measure = (part: Activity[]) => {
    if (modality === null) return part.reduce((sum, a) => sum + a.durationS, 0) / 3600;
    return rides ? part.reduce((sum, a) => sum + rideMeters(a), 0) / 1000 : CHART[modality].measure(part);
  };
  const bars = period.columns.map((span): Bar => {
    const here = mine.filter(isIn(span));
    const parts = STACK.map((m) => ({ modality: m, value: measure(here.filter((a) => a.modality === m)) })).filter((p) => p.value > 0);
    return { ...span, parts, value: parts.reduce((sum, p) => sum + p.value, 0), old: span.from < period.from };
  });
  const total = measure(within(mine, period));
  const start = activities.reduce((min, a) => (a.startAt < min ? a.startAt : min), period.to);
  const days = daysBetween(start > period.from ? addDays(start, 0) : period.from, period.to);
  return {
    bars, total,
    before: start < period.needsBy ? measure(within(mine, period.before)) : null,
    perWeek: total / Math.max(1, days / 7),
    top: niceTop(Math.max(...bars.map((b) => b.value))),
    unit: modality === null ? 'h' : CHART[modality].unit,
    format: formatOf(modality),
  };
}

export type Change = { text: string; way: -1 | 0 | 1 };

/** Quanto mudou sobre o período anterior. Distância e carga viram porcentagem; em contas pequenas, como 3 WODs no lugar de 4, a diferença diz mais. */
export function changeOf({ total, before, format }: Bars, modality: WorkoutModality | null): Change | null {
  if (before === null) return null;
  if (format(total) === format(before)) return { text: 'igual', way: 0 };
  const diff = total - before;
  const percent = before > 0 ? Math.round((Math.abs(diff) / before) * 100) : 0;
  // Quem quase não treinava antes veria "+4.800%", e quem parou, um "−100%" que não diz quanto era.
  const small = total === 0 || (modality !== 'run' && modality !== 'gym') || percent < 1 || percent > 200;
  const size = modality === 'crossfit' ? decimal(Math.abs(diff)) : format(Math.abs(diff));
  return { text: `${diff > 0 ? '+' : '−'}${small ? size : `${percent}%`}`, way: diff > 0 ? 1 : -1 };
}

/** O caminho das colunas, do primeiro treino até a última fechada: a semana pela metade pareceria uma queda. */
export function trailOf({ bars }: Bars): number[] {
  const first = bars.findIndex((b) => b.value > 0);
  return first < 0 ? [] : bars.slice(first, -1).map((b) => b.value);
}

export type PanelRecord = {
  title: string;
  modality: WorkoutModality;
  value: string;
  /** Quanto passou da melhor marca de antes do período. */
  gain: string | null;
  at: Date;
  /** Quantas vezes a marca foi batida no período. */
  times: number;
  activityId: string;
  /** Recorde de exercício abre a página dele; os outros abrem a atividade. */
  exercise: string | null;
  /** Só na mais longa: corrida, caminhada, pedalada… */
  kind?: RunKind;
};

/** O maior número de cada coisa, se foi batido no período. A primeira vez não conta. Do mais novo ao mais antigo. */
export function recordsIn(activities: Activity[], period: Period): PanelRecord[] {
  const inside = (d: Date) => d >= period.from && d < period.to;
  const found: PanelRecord[] = [];

  for (const { name, sessions } of trained(activities)) {
    const metric = metricsOf(sessions)[0];
    if (!metric) continue;
    const points = pointsOf(metric, sessions);
    const beaten = points.filter((p) => p.record && inside(p.session.at));
    const last = beaten.at(-1);
    if (!last) continue;
    const old = Math.max(...points.slice(0, points.indexOf(beaten[0])).map((p) => p.value));
    const show = (n: number) => (metric === 'load' ? kg(n) : `${n} ${METRICS[metric].unit}`);
    const { modality } = activities.find((a) => a.id === last.session.id) ?? { modality: 'gym' as const };
    found.push({ title: name, modality, value: show(last.value), gain: `+${show(last.value - old)}`, at: last.session.at, times: beaten.length, activityId: last.session.id, exercise: name });
  }

  const km = (m: number) => `${decimal(m / 1000)} km`;
  const sorted = [...activities].sort((x, y) => x.startAt.getTime() - y.startAt.getTime());
  for (const a of sorted)
    if (a.wod?.record && inside(a.startAt))
      found.push({ title: a.wod.name || a.title || 'WOD', modality: a.modality, value: a.wod.result, gain: null, at: a.startAt, times: 1, activityId: a.id, exercise: null });
  for (const kind of RUN_KIND_ORDER) {
    const runs: { activity: Activity; meters: number; before: number }[] = [];
    let far = 0;
    for (const a of sorted) {
      if (!a.run || kindOf(a) !== kind) continue;
      const meters = a.run.distanceM;
      if (far > 0 && meters > far && inside(a.startAt)) runs.push({ activity: a, meters, before: far });
      far = Math.max(far, meters);
    }
    const longest = runs.at(-1);
    if (!longest) continue;
    const { activity, meters } = longest;
    found.push({
      title: `${RUN_KINDS[kind].label} mais longa`, modality: 'run', kind, value: km(meters), gain: `+${km(meters - runs[0].before)}`, at: activity.startAt, times: runs.length,
      activityId: activity.id, exercise: null,
    });
  }
  return found.sort((a, b) => b.at.getTime() - a.at.getTime());
}

/** Em quantas séries de academia cada músculo trabalhou, como principal ou ajudando. Exercício fora do catálogo não entra. */
export function muscleSets(activities: Activity[], span: Span): Map<Muscle, number> {
  const sets = new Map<Muscle, number>();
  for (const a of within(activities, span)) {
    if (a.modality !== 'gym') continue;
    for (const s of a.sets) {
      const e = findExercise(s.exercise);
      if (e && !s.drop) for (const m of new Set([e.primary, ...e.secondary])) sets.set(m, (sets.get(m) ?? 0) + 1);
    }
  }
  return new Map([...sets].sort((a, b) => b[1] - a[1]));
}
