/** Contas de tempo da festa da Sequência. Rodam do lado das animações. */

/** Quanto já andou de `from` a `to`, de 0 a 1. */
export function part(t: number, from: number, to: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (t - from) / (to - from)));
}

export function lerp(a: number, b: number, k: number): number {
  'worklet';
  return a + (b - a) * k;
}

/** Sai rápido e freia. */
export function out(k: number): number {
  'worklet';
  return 1 - (1 - k) ** 3;
}

/** Arranca e freia. */
export function both(k: number): number {
  'worklet';
  return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
}

/** Passa um pouco do ponto e volta. */
export function back(k: number): number {
  'worklet';
  return 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
}

/** Vai e volta uma vez: 0, 1, 0. */
export function there(k: number): number {
  'worklet';
  return k <= 0 || k >= 1 ? 0 : 1 - Math.abs(k * 2 - 1);
}
