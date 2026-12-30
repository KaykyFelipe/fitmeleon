/**
 * As contas de cortar uma foto ou um vídeo. Lógica pura, usada também dentro das animações.
 * O corte nunca mexe na imagem: ele é só um retângulo guardado, e por isso sempre dá para voltar.
 */

export type Size = { width: number; height: number };
/** O corte, em pontos da imagem já virada: o meio e os lados. Com a imagem inclinada, ele continua reto na tela. */
export type Crop = { cx: number; cy: number; w: number; h: number };
export type Box = { x: number; y: number; width: number; height: number };
export type Point = { x: number; y: number };

export type RatioId = 'free' | 'original' | '1:1' | '4:5' | '9:16' | '16:9';
export const RATIOS: { id: RatioId; label: string }[] = [
  { id: 'free', label: 'Livre' },
  { id: 'original', label: 'Original' },
  { id: '1:1', label: '1:1' },
  { id: '4:5', label: '4:5' },
  { id: '9:16', label: '9:16' },
  { id: '16:9', label: '16:9' },
];

export const MAX_ANGLE = 45;
/** O menor lado do corte, em parte do menor lado da imagem. */
const SMALLEST = 0.08;

/** A imagem depois de virada de 90 em 90 graus. */
export const turned = ({ width, height }: Size, turns: number): Size => (turns % 2 === 0 ? { width, height } : { width: height, height: width });
export const whole = ({ width, height }: Size): Crop => ({ cx: width / 2, cy: height / 2, w: width, h: height });

export function ratioOf(id: RatioId, size: Size): number | null {
  if (id === 'free') return null;
  if (id === 'original') return size.width / size.height;
  const [a, b] = id.split(':').map(Number);
  return a / b;
}

/** Quanto o corte ocupa da imagem para cada lado do meio, com a imagem inclinada. */
export function reach(w: number, h: number, angle: number): Point {
  'worklet';
  const a = (angle * Math.PI) / 180;
  const cos = Math.abs(Math.cos(a));
  const sin = Math.abs(Math.sin(a));
  return { x: (w * cos + h * sin) / 2, y: (w * sin + h * cos) / 2 };
}

/** Uma distância na tela vista de dentro da imagem inclinada. */
export function unturn(dx: number, dy: number, angle: number): Point {
  'worklet';
  const a = (angle * Math.PI) / 180;
  return { x: dx * Math.cos(a) + dy * Math.sin(a), y: -dx * Math.sin(a) + dy * Math.cos(a) };
}

/** O corte cabe inteiro na imagem? Fora dela sairia um canto vazio. */
export function inside(crop: Crop, size: Size, angle: number): boolean {
  'worklet';
  const r = reach(crop.w, crop.h, angle);
  const slack = 0.01;
  return crop.cx - r.x >= -slack && crop.cy - r.y >= -slack && crop.cx + r.x <= size.width + slack && crop.cy + r.y <= size.height + slack;
}

/** O corte mais parecido com o pedido que ainda cabe: primeiro diminui, depois anda. */
export function settle(crop: Crop, size: Size, angle: number): Crop {
  'worklet';
  const r = reach(crop.w, crop.h, angle);
  const k = Math.min(1, size.width / 2 / r.x, size.height / 2 / r.y);
  const x = r.x * k;
  const y = r.y * k;
  return {
    cx: Math.max(x, Math.min(size.width - x, crop.cx)),
    cy: Math.max(y, Math.min(size.height - y, crop.cy)),
    w: crop.w * k,
    h: crop.h * k,
  };
}

/** O maior corte de uma proporção. Parte sempre da imagem inteira: trocar de proporção devolve o que a outra tinha tirado. */
export function largest(size: Size, ratio: number | null, angle: number, around?: Crop): Crop {
  const r = ratio ?? size.width / size.height;
  const w = Math.min(size.width, size.height * r);
  return settle({ cx: around?.cx ?? size.width / 2, cy: around?.cy ?? size.height / 2, w, h: w / r }, size, angle);
}

/** Vira 90 graus para a direita. `size` é a imagem antes de virar. */
export const turnRight = ({ cx, cy, w, h }: Crop, size: Size): Crop => ({ cx: size.height - cy, cy: cx, w: h, h: w });

/** Arrasta a imagem por baixo do corte. A distância vem em pontos da imagem. */
export function slide(crop: Crop, dx: number, dy: number, size: Size, angle: number): Crop {
  'worklet';
  const d = unturn(dx, dy, angle);
  return settle({ ...crop, cx: crop.cx - d.x, cy: crop.cy - d.y }, size, angle);
}

export function zoom(crop: Crop, k: number, size: Size, angle: number): Crop {
  'worklet';
  const least = Math.min(size.width, size.height) * SMALLEST;
  const by = Math.max(k, least / Math.min(crop.w, crop.h));
  return settle({ ...crop, w: crop.w * by, h: crop.h * by }, size, angle);
}

/** Puxa um canto ou um lado. `side` diz qual: -1 é a esquerda ou o alto, 1 é a direita ou o pé, 0 é nenhum. O lado oposto fica parado. */
export function pull(crop: Crop, side: Point, dx: number, dy: number, size: Size, angle: number, ratio: number | null): Crop {
  'worklet';
  const least = Math.min(size.width, size.height) * SMALLEST;
  let w = Math.max(least, crop.w + side.x * dx);
  let h = Math.max(least, crop.h + side.y * dy);
  if (ratio !== null) {
    const k = side.x === 0 ? h / crop.h : side.y === 0 ? w / crop.w : Math.max(w / crop.w, h / crop.h);
    w = crop.w * k;
    h = crop.h * k;
  }
  const at = (t: number): Crop => {
    const nw = crop.w + (w - crop.w) * t;
    const nh = crop.h + (h - crop.h) * t;
    const d = unturn((side.x * (nw - crop.w)) / 2, (side.y * (nh - crop.h)) / 2, angle);
    return { cx: crop.cx + d.x, cy: crop.cy + d.y, w: nw, h: nh };
  };
  if (inside(at(1), size, angle)) return at(1);
  // Passou da borda: vai até onde dá.
  let low = 0;
  let high = 1;
  for (let i = 0; i < 20; i += 1) {
    const middle = (low + high) / 2;
    if (inside(at(middle), size, angle)) low = middle;
    else high = middle;
  }
  return at(low);
}

/** O maior quadro de uma proporção no espaço da tela, no meio dele. */
export function fit(ratio: number, stage: Size, pad = 0): Box {
  'worklet';
  const room = { width: Math.max(1, stage.width - pad * 2), height: Math.max(1, stage.height - pad * 2) };
  const width = Math.min(room.width, room.height * ratio);
  const height = width / ratio;
  return { x: (stage.width - width) / 2, y: (stage.height - height) / 2, width, height };
}

/** Como a imagem está na tela: o quadro do corte, o corte, a inclinação e quantas vezes ela foi virada. */
export type View = { box: Box; crop: Crop; angle: number; turns: number; size: Size };

/** Do ponto tocado na tela para o ponto da imagem original. É o que prende o texto e o desenho à foto, e não à tela. */
export function toImage({ x, y }: Point, { box, crop, angle, turns, size }: View): Point {
  'worklet';
  const k = crop.w / box.width;
  const d = unturn((x - box.x - box.width / 2) * k, (y - box.y - box.height / 2) * k, angle);
  const px = crop.cx + d.x;
  const py = crop.cy + d.y;
  const q = ((turns % 4) + 4) % 4;
  if (q === 1) return { x: py, y: size.height - px };
  if (q === 2) return { x: size.width - px, y: size.height - py };
  if (q === 3) return { x: size.width - py, y: px };
  return { x: px, y: py };
}

/** Os passos do Skia para desenhar a imagem original no quadro da tela. A ordem importa. */
export function place(box: Box, crop: Crop, angle: number) {
  'worklet';
  return [
    { translateX: box.x + box.width / 2 },
    { translateY: box.y + box.height / 2 },
    { scale: box.width / crop.w },
    { rotate: (angle * Math.PI) / 180 },
    { translateX: -crop.cx },
    { translateY: -crop.cy },
  ];
}
export function quarter(turns: number, { width, height }: Size) {
  'worklet';
  const q = ((turns % 4) + 4) % 4;
  return [{ translateX: q === 1 ? height : q === 2 ? width : 0 }, { translateY: q === 2 ? height : q === 3 ? width : 0 }, { rotate: (q * Math.PI) / 2 }];
}

/** Um texto na imagem: o meio, a caixa e o quanto está girado. */
export type Spot = { id: string; x: number; y: number; width: number; height: number; turn: number };

/** O texto de cima que está debaixo do dedo. `slack` é a folga em volta, em pontos da imagem. */
export function hit(point: Point, spots: Spot[], slack: number): string | null {
  'worklet';
  for (let i = spots.length - 1; i >= 0; i -= 1) {
    const s = spots[i];
    const d = unturn(point.x - s.x, point.y - s.y, s.turn);
    if (Math.abs(d.x) <= s.width / 2 + slack && Math.abs(d.y) <= s.height / 2 + slack) return s.id;
  }
  return null;
}
