import type { Activity } from '@/profile/types';
import type { WorkoutModality } from '@/theme';
// Caminhos com extensão: os testes rodam no Node.
import { addDays } from '../profile/stats.ts';
import { onDay } from './day.ts';
import { daysAgo, distance, ofSport, rotation, type Plan } from './plans.ts';
import { footMeters, kindOf, rideMeters, RUN_KINDS, type RunKind } from './run-kinds.ts';

/** Os esportes da aba Treinos (docs/especificacao.md, seção 3). Lógica pura, sem tela nem banco. */

/** Tipos de treino guardados no banco. Um tipo pode ter mais de um esporte: o que o GPS grava é sempre `run`, e `run.kind` diz qual. */
export const WORKOUT_TYPES: WorkoutModality[] = ['gym', 'run', 'crossfit', 'home'];

/** Cada esporte tem o próprio cartão e a própria tela. */
export type Sport = Exclude<WorkoutModality, 'run'> | RunKind;
type Icon = (typeof RUN_KINDS)[RunKind]['icon'] | 'dumbbell' | 'weight-lifter' | 'home-variant';
type Info = { label: string; type: WorkoutModality; icon: Icon; /** Para quem ainda não fez nenhum. */ invite: string };

const outside = (kind: RunKind): Info => ({ label: RUN_KINDS[kind].label, type: 'run', icon: RUN_KINDS[kind].icon, invite: RUN_KINDS[kind].hint });
export const SPORT: Record<Sport, Info> = {
  gym: { label: 'Musculação', type: 'gym', icon: 'dumbbell', invite: 'Monte a sua primeira ficha' },
  crossfit: { label: 'Crossfit', type: 'crossfit', icon: 'weight-lifter', invite: 'Registre o seu primeiro WOD' },
  home: { label: 'Casa', type: 'home', icon: 'home-variant', invite: 'Registre o seu primeiro treino' },
  run: outside('run'),
  walk: outside('walk'),
  ride: outside('ride'),
  hike: outside('hike'),
  trail: outside('trail'),
};

/** O catálogo, por grupo. A ordem daqui é a ordem dos cartões que empatam. */
export const SPORT_GROUPS: { title: string; sports: Sport[] }[] = [
  { title: 'Academia e casa', sports: ['gym', 'crossfit', 'home'] },
  { title: 'Ar livre', sports: ['run', 'walk', 'ride', 'hike', 'trail'] },
];
export const SPORTS: Sport[] = SPORT_GROUPS.flatMap((g) => g.sports);

export const toSport = (v: unknown): Sport | null => SPORTS.find((s) => s === v) ?? null;
/** O tipo de GPS do esporte; `null` nos que não têm percurso. */
export const kindOfSport = (s: Sport): RunKind | null => (SPORT[s].type === 'run' ? (s as RunKind) : null);
export const sportOf = (a: Pick<Activity, 'modality' | 'run'>): Sport => (a.modality === 'run' ? kindOf(a) : a.modality);
export const ofThisSport = (activities: Activity[], s: Sport) => activities.filter((a) => sportOf(a) === s);
/** Fichas de corrida são só da Corrida: caminhada, pedalada e trilha não têm. */
export const hasPlans = (s: Sport) => s === SPORT[s].type;
const plansOf = (plans: Plan[], s: Sport) => (hasPlans(s) ? ofSport(plans, SPORT[s].type) : []);

const time = (at: unknown) => (typeof at === 'number' && Number.isFinite(at) ? at : 0);

/** O último esporte aberto e quando foi, em milissegundos. */
export type SportChoice = { sport: Sport; at: number };
/** Os esportes da página. `fixed`: a pessoa arrumou com o dedo, e a ordem é a dela. */
export type MySports = { list: Sport[]; fixed: boolean; at: number };

/** Lê o que veio do aparelho ou do banco. Qualquer coisa fora do esperado conta como "nunca escolheu". */
export function toChoice(sport: unknown, at: unknown): SportChoice | null {
  const known = toSport(sport);
  return known ? { sport: known, at: time(at) } : null;
}
/** Esporte que esta versão do app não conhece fica de fora, sem perder os outros. */
export function toMySports(list: unknown, fixed: unknown, at: unknown): MySports | null {
  if (!Array.isArray(list)) return null;
  const known = [...new Set(list.map(toSport).filter((s) => s !== null))];
  return known.length > 0 ? { list: known, fixed: fixed === true, at: time(at) } : null;
}

/** Entre o aparelho e o banco vale a escolha mais nova: sem internet, o aparelho pode estar na frente. */
export function latest<T extends { at: number }>(a: T | null, b: T | null): T | null {
  if (!a || !b) return a ?? b;
  return b.at > a.at ? b : a;
}

/** O que a pessoa já faz, para a página de quem usava o app antes de existir a escolha: o que treinou, o que tem ficha e o último aberto. */
export const alreadyDone = (activities: Activity[], plans: Plan[], last: Sport | null): Sport[] =>
  SPORTS.filter((s) => s === last || plansOf(plans, s).length > 0 || activities.some((a) => sportOf(a) === s));

/** Quantos dias contam para saber o que a pessoa mais treina. */
const LATELY = 30;

/**
 * A ordem dos cartões. O mais treinado dos últimos 30 dias vem na frente; no empate, ou sem treino, o último aberto. Os outros não mudam
 * de lugar entre si. Depois que a pessoa arruma a página, vale a ordem dela.
 */
export function sportOrder({ list, fixed }: Pick<MySports, 'list' | 'fixed'>, activities: Activity[], now: Date, last: Sport | null): Sport[] {
  if (fixed || list.length < 2) return list;
  const since = addDays(now, -LATELY);
  const lately = activities.filter((a) => a.startAt >= since);
  const times = (s: Sport) => ofThisSport(lately, s).length;
  const [first] = [...(last && list.includes(last) ? [last] : []), ...list].sort((a, b) => times(b) - times(a));
  return [first, ...list.filter((s) => s !== first)];
}

/** Leva um esporte para outro lugar da página. */
export function moved(list: Sport[], sport: Sport, to: number): Sport[] {
  const rest = list.filter((s) => s !== sport);
  rest.splice(Math.max(0, Math.min(rest.length, to)), 0, sport);
  return rest;
}

/** A linha de baixo do nome, na página: o que há para fazer ou o que já foi feito hoje. */
export function sportLine(sport: Sport, plans: Plan[], activities: Activity[], now: Date, open = false): string {
  if (open) return 'Treino aberto';
  const list = ofThisSport(activities, sport);
  const today = onDay(list, now);
  if (today.length > 0) {
    const sum = (measure: (a: Activity) => number) => Math.round(today.reduce((n, a) => n + measure(a), 0));
    const meters = sum(footMeters) || sum(rideMeters);
    return `Hoje: ${meters > 0 ? distance(meters) : today[0].title || 'treino feito'}`;
  }
  const [next] = rotation(plansOf(plans, sport), list);
  if (next) return `Próxima: ${next.name}`;
  return list.length > 0 ? `Último: ${daysAgo(list[0].startAt, now)}` : SPORT[sport].invite;
}
