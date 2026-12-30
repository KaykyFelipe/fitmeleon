/** Contas da foto e do vídeo na tela inteira (docs/especificacao.md, "Tocar na foto"). Lógica pura, usada também dentro das animações. */

type Size = { width: number; height: number };
export type Shift = { x: number; y: number };
export type Place = Size & Shift;

/** Passa pouco do espaço: fica inteira, sem perder um fio do alto e do pé. */
const NEARLY = 1.03;

/**
 * Onde a foto fica: na largura toda, abaixo da hora e acima da última linha de botões, com preto só em cima e embaixo.
 * A comprida demais perde um pouco do alto e do pé, por igual; sem os botões, `bareOf` mostra ela inteira.
 * `foot`: altura de tudo o que há embaixo. `last`: só da última linha, que nenhuma foto cobre. A comprida passa por trás do que há entre as duas.
 */
export function placeOf(ratio: number, screen: Size, top: number, foot: number, last: number): Place {
  const room = screen.height - top - last;
  const whole = screen.width / ratio;
  const height = whole <= room * NEARLY ? whole : room;
  return { x: 0, y: top + Math.max(0, (screen.height - top - foot - height) / 2), width: screen.width, height };
}

/** Com os botões escondidos, a foto cortada aparece inteira, na tela toda. As outras não saem do lugar. */
export function bareOf(place: Place, ratio: number, screen: Size): Place {
  const whole = screen.width / ratio;
  return whole <= place.height + 1 ? place : { ...place, y: (screen.height - whole) / 2, height: whole };
}

/** Amplia de `from` para `to` com o ponto tocado parado embaixo do dedo. Se o dedo andou, a foto vai junto. */
export function zoomAt(place: Place, shift: Shift, from: number, to: number, held: Shift, finger: Shift): Shift {
  'worklet';
  const [x, y] = [place.x + place.width / 2, place.y + place.height / 2];
  return { x: finger.x - x - ((held.x - x - shift.x) * to) / from, y: finger.y - y - ((held.y - y - shift.y) * to) / from };
}

function keep(start: number, size: number, shift: number, zoom: number, screen: number): number {
  'worklet';
  const spare = (size * zoom - screen) / 2;
  if (zoom <= 1 || spare <= 0) return 0;
  const off = start + size / 2 - screen / 2;
  return Math.max(-spare, Math.min(spare, off + shift)) - off;
}

/** Ampliada, a foto não deixa a borda dela entrar na tela. O lado que ainda cabe volta ao lugar. */
export function keepIn(place: Place, shift: Shift, zoom: number, screen: Size): Shift {
  'worklet';
  return { x: keep(place.x, place.width, shift.x, zoom, screen.width), y: keep(place.y, place.height, shift.y, zoom, screen.height) };
}

/** Quanto o vídeo cresce ao deitar para ocupar a tela no comprido. */
export function turnedScale(place: Size, screen: Size): number {
  'worklet';
  return Math.min(screen.height / place.width, screen.width / place.height);
}

/** Segundos que dois toques em um lado do vídeo andam. */
export const JUMP_S = 10;
/** Os lados que andam. No meio, dois toques ampliam. */
const SIDE = 0.35;
export function jumpOf(part: number): number {
  'worklet';
  return part < SIDE ? -JUMP_S : part > 1 - SIDE ? JUMP_S : 0;
}
/** O segundo para onde o vídeo vai. O fim fica um pouco antes: nele, o vídeo recomeçaria. */
export const jumpTo = (time: number, by: number, duration: number) => Math.max(0, Math.min(duration - 0.2, time + by));

const RATES = [1, 1.25, 1.5, 2];
export const nextRate = (rate: number) => RATES[(RATES.indexOf(rate) + 1) % RATES.length];
export const rateText = (rate: number) => `${String(rate).replace('.', ',')}x`;

/** Folga em volta da foto encolhida. */
const AIR = 10;
/** Com os comentários abertos, a foto encolhe para caber entre a hora e a folha, que começa em `edge`. Diz quanto ela sobe e o tamanho. */
export function miniOf(place: Place, top: number, edge: number): { y: number; scale: number } {
  'worklet';
  return { y: (top + edge) / 2 - place.y - place.height / 2, scale: Math.min(1, Math.max(0.05, (edge - top - AIR * 2) / place.height)) };
}
/** Onde a folha dos comentários começa, em partes da tela: parada e com o teclado aberto. */
export const TALK_EDGE = { calm: 0.34, typing: 0.23 };
