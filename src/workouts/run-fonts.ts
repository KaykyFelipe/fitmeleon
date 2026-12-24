/** Tamanho das letras da corrida, pela janela. Lógica pura. */

/** O Android fecha o app com letra de tamanho zero, e a janela pode chegar sem medida no primeiro quadro. */
export const MIN_FONT = 10;
const fit = (...limits: number[]) => Math.max(MIN_FONT, Math.min(...limits));

const MAX_WIDTH = 560;
const SIDE = 22;
export const LIVE_GAP = 16;

/** Correndo: distância e ritmo médio lado a lado, e os números menores embaixo. O resto da tela é do mapa. */
export function liveFonts({ width, height }: { width: number; height: number }, km: string, pace: string, time: string) {
  const half = (Math.min(width, MAX_WIDTH) - SIDE * 2 - LIVE_GAP) / 2;
  // A vírgula e os sinais de minuto ocupam meia letra.
  const letters = Math.max(km.length - 0.5, pace.length - 1);
  return { big: fit(60, half / (letters * 0.62), height * 0.075), small: fit(25, half / (time.length * 0.62), height * 0.035) };
}

/** No resumo, os três números ficam na mesma linha, também em celular estreito e em corrida de mais de uma hora. */
export function finishedFonts(width: number, numbers: string[]) {
  const scale = Math.min(1, width / 390) * Math.min(1, 13.2 / numbers.join('').length);
  return { main: fit(42 * scale), other: fit(30 * scale) };
}
