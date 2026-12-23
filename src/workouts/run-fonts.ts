/** Tamanho das letras da corrida, pela janela. Lógica pura. */

/** O Android fecha o app com letra de tamanho zero, e a janela pode chegar sem medida no primeiro quadro. */
export const MIN_FONT = 10;
const fit = (...limits: number[]) => Math.max(MIN_FONT, Math.min(...limits));

const MAX_WIDTH = 560;
const SIDE = 24;

/** Correndo: a distância e os três números de baixo. */
export function liveFonts({ width, height }: { width: number; height: number }, km: string, time: string) {
  const room = Math.min(width, MAX_WIDTH) - SIDE * 2;
  return {
    // A vírgula ocupa meia letra. O número precisa caber na largura e, em celular baixo, deixar lugar para o percurso.
    big: fit(136, (room - 58) / ((km.length - 0.5) * 0.6), height * 0.17),
    // Depois de uma hora, o tempo ganha duas casas.
    small: fit(29, room * (time.length > 5 ? 0.077 : 0.085)),
  };
}

/** No resumo, os três números ficam na mesma linha, também em celular estreito e em corrida de mais de uma hora. */
export function finishedFonts(width: number, numbers: string[]) {
  const scale = Math.min(1, width / 390) * Math.min(1, 13.2 / numbers.join('').length);
  return { main: fit(42 * scale), other: fit(30 * scale) };
}
