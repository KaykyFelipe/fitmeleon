import type { Activity } from '@/profile/types';
import type { WorkoutModality } from '@/theme';
// Caminhos com extensão: os testes rodam no Node.
import { addDays } from '../profile/stats.ts';
import { onDay } from './day.ts';
import { daysAgo, distance, ofSport, rotation, type Plan } from './plans.ts';
import { footMeters, rideMeters } from './run-kinds.ts';

/** Tipos de treino da aba Treinos (docs/especificacao.md, seção 3). Lógica pura, sem tela nem banco. */

export const SPORTS: WorkoutModality[] = ['gym', 'run', 'crossfit', 'home'];

/** O último tipo aberto e quando foi, em milissegundos. */
export type SportChoice = { sport: WorkoutModality; at: number };

/** Lê o que veio do aparelho ou do banco. Qualquer coisa fora do esperado conta como "nunca escolheu". */
export function toChoice(sport: unknown, at: unknown): SportChoice | null {
  const known = SPORTS.find((s) => s === sport);
  return known ? { sport: known, at: typeof at === 'number' && Number.isFinite(at) ? at : 0 } : null;
}

/** Entre o aparelho e o banco vale a escolha mais nova: sem internet, o aparelho pode estar na frente. */
export function latest(a: SportChoice | null, b: SportChoice | null): SportChoice | null {
  if (!a || !b) return a ?? b;
  return b.at > a.at ? b : a;
}

/** Quantos dias contam para saber o que a pessoa mais treina. */
const LATELY = 30;

/** O mais treinado dos últimos 30 dias vem na frente. No empate, ou sem treino, o último aberto. Os outros não mudam de lugar entre si. */
export function sportOrder(activities: Activity[], now: Date, last: WorkoutModality | null): WorkoutModality[] {
  const since = addDays(now, -LATELY);
  const lately = activities.filter((a) => a.startAt >= since);
  const times = (s: WorkoutModality) => lately.filter((a) => a.modality === s).length;
  const [first] = [last ?? SPORTS[0], ...SPORTS].sort((a, b) => times(b) - times(a));
  return [first, ...SPORTS.filter((s) => s !== first)];
}

/** Para quem ainda não fez nada daquele tipo. */
const INVITE: Record<WorkoutModality, string> = {
  gym: 'Monte a sua primeira ficha',
  run: 'Corrida, caminhada e mais',
  crossfit: 'Registre o seu primeiro WOD',
  home: 'Registre o seu primeiro treino',
};

/** A linha de baixo do nome, na página dos tipos: o que há para fazer ou o que já foi feito hoje. */
export function sportLine(sport: WorkoutModality, plans: Plan[], activities: Activity[], now: Date, open = false): string {
  if (open) return 'Treino aberto';
  const list = activities.filter((a) => a.modality === sport);
  const today = onDay(list, now);
  if (today.length > 0) {
    const sum = (measure: (a: Activity) => number) => Math.round(today.reduce((n, a) => n + measure(a), 0));
    const meters = sum(footMeters) || sum(rideMeters);
    return `Hoje: ${meters > 0 ? distance(meters) : today[0].title || 'treino feito'}`;
  }
  const [next] = rotation(ofSport(plans, sport), list);
  if (next) return `Próxima ficha: ${next.name}`;
  return list.length > 0 ? `Último treino: ${daysAgo(list[0].startAt, now)}` : INVITE[sport];
}
