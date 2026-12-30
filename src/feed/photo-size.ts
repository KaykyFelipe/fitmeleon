type Size = { width: number; height: number };

/** Espaço entre as fotos no quadro do post. */
export const PHOTO_GAP = 4;
/** Até onde a foto cresce no feed, em larguras da coluna. As proporções são as do X: a 4:5 ainda ocupa a largura toda; a mais alta fica estreita, à esquerda. */
const TALLEST = 1.25;
/** O vídeo sozinho é maior. O em pé perde um pouco em cima e embaixo, no máximo isto, e a 9:16 ocupa a largura toda. Tocar abre inteiro. */
const TALLEST_VIDEO = 1.5;
const VIDEO_KEEPS = 27 / 32;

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
  photos.length > 2 ? rowPhotos(photos, room, room * TALLEST) : photos.length === 1 && photos[0].video ? [videoFrame(photos[0], room)] : wholePhotos(photos, room, room * TALLEST, gap);

/** As mesmas fotos em um quadro que já tem a largura delas, como o cartão que se levanta da lista: elas o enchem, sem estreitar outra vez. */
export function snugPhotos(photos: (Size & { video?: unknown })[], width: number, gap: number): Size[] {
  const sizes = feedPhotos(photos, width, gap);
  const grow = (width - gap * (sizes.length - 1)) / sum(sizes.map((s) => s.width));
  return sizes.map((s) => ({ width: s.width * grow, height: s.height * grow }));
}

function videoFrame(video: Size, room: number): Size {
  const ratio = ratioOf(video);
  const shown = Math.max(ratio, Math.min(1 / TALLEST_VIDEO, ratio / VIDEO_KEEPS));
  const width = Math.min(room, room * TALLEST_VIDEO * shown);
  return { width, height: width / shown };
}

/** Na fileira, a foto mais larga deixa ver a beirada da próxima: é o que conta que há mais. */
const ROW_WIDEST = 0.92;
/** Mais deitada que isto, a foto perde as pontas na fileira. Inteira, ela deixaria as outras minúsculas. */
const ROW_FLAT = 16 / 9;

/** De três fotos em diante, uma fileira que corre para o lado, com todas na mesma altura. */
export function rowPhotos(photos: Size[], room: number, tallest: number): Size[] {
  const ratios = photos.map((p) => Math.min(ROW_FLAT, ratioOf(p)));
  const height = Math.min(tallest, (room * ROW_WIDEST) / Math.max(...ratios));
  return ratios.map((ratio) => ({ width: height * ratio, height }));
}

/** Até onde a fileira anda para a foto `index` aparecer inteira, começando na coluna do post. */
export const rowStop = (sizes: Size[], index: number, gap: number, room: number) =>
  Math.max(0, Math.min(sum(sizes.slice(0, index).map((s) => s.width + gap)), sum(sizes.map((s) => s.width)) + gap * (sizes.length - 1) - room));
