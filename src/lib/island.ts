/** Um lugar da tela que o vidro tapa: a ilha dinâmica ou o recorte do iPhone, o furo da câmera do Android. */
export type Spot = { x: number; y: number; width: number };
export type HoleSpot = Spot & { words: boolean };
export type Rect = { x: number; y: number; width: number; height: number };

/** A ilha mede 126 × 37 em uma tela de 393 pontos, e o recorte é mais largo que isso. O nome cabe nos dois com folga. */
const WORDS = 96;
/** Do centro da ilha até o fim da área do relógio. */
const ISLAND = 29.5;
const NOTCH = 15;

/** O centro da ilha ou do recorte. `null` nos iPhones de tela sem nenhum dos dois. */
export function islandSpot(screen: number, top: number): Spot | null {
  if (top < 30) return null;
  // Com "Zoom da Tela", o iPhone encolhe os pontos: a conta é pela proporção, que não muda.
  const zoom = Math.min(1, screen / 393);
  const island = top / screen > 0.1355;
  return { x: screen / 2, y: island ? top - ISLAND * zoom : NOTCH, width: WORDS * zoom };
}

/** O furo da câmera. Alguns aparelhos contam desde a borda da tela: o furo é a ponta de baixo. */
export function holeSpot({ x, y, width, height }: Rect): HoleSpot {
  const size = Math.min(width, height);
  // Um recorte largo, no lugar de um furo, tem espaço para o nome inteiro.
  const words = width >= 110;
  return { x: x + width / 2, y: y + height - size / 2, width: words ? Math.min(WORDS, width * 0.7) : size * 0.68, words };
}
