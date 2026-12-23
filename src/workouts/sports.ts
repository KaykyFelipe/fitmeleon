import type { WorkoutModality } from '@/theme';

/** Tipos de treino da aba Treinos (docs/especificacao.md, seção 3). Lógica pura, sem tela nem banco. */

/** Ordem das opções, da mais perto do dedo para a mais longe. */
export const SPORTS: WorkoutModality[] = ['gym', 'run', 'crossfit', 'home'];

/** Distância entre o centro de uma opção e o da seguinte, e da primeira até o alto da barra. */
export const OPTION_STEP = 68;
export const OPTION_FIRST = 64;

/** Opção embaixo do dedo. `up` é quanto ele está acima do alto da barra; perto dela, ainda não há escolha. */
export function optionAt(up: number): WorkoutModality | null {
  if (up < OPTION_FIRST / 2) return null;
  return SPORTS[Math.min(SPORTS.length - 1, Math.max(0, Math.round((up - OPTION_FIRST) / OPTION_STEP)))];
}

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
