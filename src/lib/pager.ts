import { rubber } from './pull.ts';

/** Contas de deslizar entre páginas lado a lado. Só contas, para dar para testar sem o app. Rodam do lado das animações. */

/** Quanto de uma página o dedo precisa andar para a troca valer sem pressa. */
const LET_GO = 0.32;
/** Um peteleco, em pontos por segundo, troca de página mesmo andando pouco. */
const FLICK = 500;

/** Onde as páginas estão: 0 é a primeira, 1 a segunda, 0,5 o meio do caminho. Passando da primeira ou da última, elas resistem. */
export function pageAt(from: number, dragged: number, width: number, count: number): number {
  'worklet';
  const at = from - dragged / width;
  const last = count - 1;
  if (at < 0) return -rubber(-at, 1);
  return at > last ? last + rubber(at - last, 1) : at;
}

/** Em que página elas param quando o dedo solta. Um gesto anda no máximo uma página. */
export function landOn(from: number, at: number, velocity: number, count: number): number {
  'worklet';
  const home = Math.round(from);
  const moved = at - home;
  // Para a esquerda, o dedo anda ao contrário das páginas.
  const step = velocity <= -FLICK ? (moved >= 0 ? 1 : 0) : velocity >= FLICK ? (moved <= 0 ? -1 : 0) : Math.abs(moved) > LET_GO ? Math.sign(moved) : 0;
  return Math.min(count - 1, Math.max(0, home + step));
}
