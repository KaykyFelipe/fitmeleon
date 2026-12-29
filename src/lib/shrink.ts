/** Contas da barra que encolhe até sobrar só a casa. `p` vai de 0 (inteira) a 1 (só a casa) e passa um pouco dos dois. Rodam do lado das animações. */

/** Quanto se vê de uma aba. A mais longe da casa some primeiro e volta por último. */
export function seen(p: number, index: number, count: number): number {
  'worklet';
  const after = count - 1 - index;
  const from = after * 0.05;
  const to = 0.34 + after * 0.07;
  return 1 - Math.min(1, Math.max(0, (p - from) / (to - from)));
}

/** Quanto se vê do nome da casa, que some para ela ficar sozinha. */
export function named(p: number): number {
  'worklet';
  return 1 - Math.min(1, Math.max(0, p / 0.45));
}

/** De um valor a outro, sem passar deles. */
export function between(p: number, a: number, b: number): number {
  'worklet';
  return a + (b - a) * Math.min(1, Math.max(0, p));
}
