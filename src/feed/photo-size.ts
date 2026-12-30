type Size = { width: number; height: number };
type Frame = Size & { x: number; y: number };

/** Espaço entre as fotos no quadro do post. */
export const PHOTO_GAP = 3;
/** Até onde a foto cresce no feed, em larguras da coluna. As proporções são as do X: a 4:5 ainda ocupa a largura toda; a mais alta fica estreita, à esquerda. */
const TALLEST = 1.25;
/** O vídeo sozinho pode ser um pouco mais alto. */
const TALLEST_VIDEO = 1.5;

/** Foto sem medida guardada fica num quadro de retrato. */
const ratioOf = ({ width, height }: Size) => (width > 0 && height > 0 ? width / height : 0.8);
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** As fotos de um post, lado a lado e na mesma altura, sempre inteiras. O que não cabe na altura fica mais estreito, nunca cortado. */
export function wholePhotos(photos: Size[], room: number, tallest: number, gap: number): Size[] {
  const ratios = photos.map(ratioOf);
  const height = Math.min(tallest, (room - gap * (photos.length - 1)) / sum(ratios));
  return ratios.map((ratio) => ({ width: height * ratio, height }));
}

/** As fotos no feed: sempre inteiras, sem precisar rolar para ver uma foto em pé. */
export const feedPhotos = (photos: (Size & { video?: unknown })[], room: number, gap: number): Size[] =>
  wholePhotos(photos, room, room * (photos.length === 1 && photos[0].video ? TALLEST_VIDEO : TALLEST), gap);

/** Onde está cada foto do post, a partir do lugar de uma delas na tela. */
export function besides(from: Frame, photos: Size[], index: number, gap: number): Frame[] {
  const widths = photos.map((p, i) => (i === index ? from.width : from.height * ratioOf(p)));
  const start = (i: number) => sum(widths.slice(0, i)) + gap * i;
  return widths.map((width, i) => ({ ...from, width, x: from.x + start(i) - start(index) }));
}
