import type { WorkoutModality } from '@/theme';
// Caminhos diretos: os testes rodam no Node, que não conhece o atalho `@/`.
import { findExercise } from '../workouts/catalog.ts';
import { kg } from '../workouts/describe.ts';
import type { Muscle } from '../workouts/muscles.ts';
import { METRICS, metricsOf, pointsOf, trained } from '../workouts/progress.ts';
import { kindOf, RUN_KIND_ORDER, RUN_KINDS, type RunKind } from '../workouts/run-kinds.ts';
import { addDays, CHART, formatHours, MODALITY_ORDER, niceTop, startOfWeek } from './stats.ts';
import type { Activity } from './types';

/** Contas da aba Evolução (docs/especificacao.md, seção 3), no fuso do aparelho. Todas recebem `now` para dar para testar. */

export type PeriodId = '4s' | '12s' | '12m';
export const PERIODS: { value: PeriodId; label: string; before: string; history: string }[] = [
  { value: '4s', label: '4 semanas', before: 'as 4 semanas anteriores', history: '8 semanas' },
  { value: '12s', label: '12 semanas', before: 'as 12 semanas anteriores', history: '24 semanas' },
  { value: '12m', label: '12 meses', before: 'os 12 meses anteriores', history: '24 meses' },
];

/** De `from`, inclusive, até `to`, exclusive. */
export type Span = { from: Date; to: Date };
export type Period = Span & {
  id: PeriodId;
  /** Uma barra do gráfico: semana ou mês. */
  bars: Span[];
  /** Um pedaço da cauda: dia ou semana. */
  pieces: Span[];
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
  const monday = startOfWeek(now);
  if (id === '12m') {
    const month = (i: number) => new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    const from = month(0);
    const first = startOfWeek(from);
    const weeks = Math.round(daysBetween(first, monday) / 7) + 1;
    return {
      id, from, to,
      bars: steps(12, month),
      pieces: steps(weeks, (i) => addDays(first, i * 7)),
      before: { from: month(-12), to: new Date(now.getFullYear() - 1, now.getMonth(), now.getDate() + 1) },
      needsBy: month(-11),
    };
  }
  const weeks = id === '4s' ? 4 : 12;
  const from = addDays(monday, -(weeks - 1) * 7);
  const bars = steps(weeks, (i) => addDays(from, i * 7));
  return {
    id, from, to, bars,
    pieces: id === '4s' ? steps(daysBetween(from, to), (i) => addDays(from, i)) : bars,
    before: { from: addDays(from, -weeks * 7), to: addDays(to, -weeks * 7) },
    needsBy: addDays(from, -(weeks - 1) * 7),
  };
}

/** Só o que aconteceu no período. */
export const within = (activities: Activity[], span: Span) => activities.filter(isIn(span));

/** Cauda do camaleão: em cada dia ou semana, a modalidade que durou mais; `null` sem treino. */
export function tail(activities: Activity[], period: Period): (WorkoutModality | null)[] {
  const list = within(activities, period);
  return period.pieces.map((piece) => {
    const seconds = new Map<WorkoutModality, number>();
    for (const a of list.filter(isIn(piece))) seconds.set(a.modality, (seconds.get(a.modality) ?? 0) + a.durationS);
    return [...seconds].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  });
}

/** Modalidades treinadas no período, na ordem fixa do app. */
export const usedIn = (activities: Activity[], span: Span) => {
  const list = within(activities, span);
  return MODALITY_ORDER.filter((m) => list.some((a) => a.modality === m));
};

export type Bar = Span & { value: number; parts: { modality: WorkoutModality; value: number }[] };
export type Bars = {
  bars: Bar[];
  total: number;
  /** Média por semana, até hoje. Quem começou no meio do período conta a partir do primeiro treino. */
  perWeek: number;
  top: number;
  /** Unidade do eixo. */
  unit: string;
  format: (value: number) => string;
};

const decimal = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
/** 90 minutos viram "1h30"; as outras medidas são o número com a unidade. */
const formatOf = (modality: WorkoutModality | null) => (value: number) => {
  if (modality === null) return formatHours(value * 3600);
  if (modality === 'home') return formatHours(value * 60);
  if (modality === 'crossfit') return `${decimal(value)} ${value === 1 ? 'WOD' : 'WODs'}`;
  return `${decimal(value)} ${CHART[modality].unit}`;
};

/** Barras do gráfico. Sem modalidade, é o tempo de todas, em horas; com uma, é a medida dela. */
export function barsOf(activities: Activity[], period: Period, modality: WorkoutModality | null): Bars {
  const list = within(activities, period).filter((a) => modality === null || a.modality === modality);
  const measure = (part: Activity[]) => (modality === null ? part.reduce((sum, a) => sum + a.durationS, 0) / 3600 : CHART[modality].measure(part));
  const bars = period.bars.map((span): Bar => {
    const here = list.filter(isIn(span));
    const parts = MODALITY_ORDER.map((m) => ({ modality: m, value: measure(here.filter((a) => a.modality === m)) })).filter((p) => p.value > 0);
    return { ...span, parts, value: parts.reduce((sum, p) => sum + p.value, 0) };
  });
  const total = bars.reduce((sum, b) => sum + b.value, 0);
  const start = activities.reduce((min, a) => (a.startAt < min ? a.startAt : min), period.to);
  const days = daysBetween(start > period.from ? addDays(start, 0) : period.from, period.to);
  return {
    bars, total,
    perWeek: total / Math.max(1, days / 7),
    top: niceTop(Math.max(...bars.map((b) => b.value))),
    unit: modality === null ? 'h' : CHART[modality].unit,
    format: formatOf(modality),
  };
}

export type Comparison = { label: string; modality: WorkoutModality | null; now: number; before: number; format: (value: number) => string };

/** Agora e antes, na mesma medida. `null` quando ainda não há treino antigo o bastante para comparar. */
export function compare(activities: Activity[], period: Period): Comparison[] | null {
  if (!activities.some((a) => a.startAt < period.needsBy)) return null;
  const [now, before] = [within(activities, period), within(activities, period.before)];
  const row = (label: string, modality: WorkoutModality | null, measure: (list: Activity[]) => number, format: (v: number) => string): Comparison => ({
    label, modality, format, now: measure(now), before: measure(before),
  });
  const days = (list: Activity[]) => new Set(list.map((a) => a.startAt.toDateString())).size;
  const LABEL: Record<WorkoutModality, string> = { run: 'Distância', gym: 'Volume', crossfit: 'WODs', home: 'Tempo' };
  return [
    row('Dias com treino', null, days, decimal),
    row('Tempo de treino', null, (l) => l.reduce((sum, a) => sum + a.durationS, 0) / 3600, formatOf(null)),
    ...MODALITY_ORDER.map((m) => row(LABEL[m], m, (l) => CHART[m].measure(l.filter((a) => a.modality === m)), formatOf(m))),
  ].filter((r) => r.now > 0 || r.before > 0);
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
