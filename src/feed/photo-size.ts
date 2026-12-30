type Size = { width: number; height: number };
type Frame = Size & { x: number; y: number };

/** Espaço entre as fotos no quadro do post. */
export const PHOTO_GAP = 3;
/** Altura máxima da foto no feed, em parte da tela: só pesa no tablet e no celular deitado. */
export const TALLEST = 0.7;
/** O formato de toda foto no feed, venha de onde vier: 4:5. Tocar abre a foto inteira. */
export const FEED_RATIO = 0.8;
/** Sem ajuste, aparece o meio da foto. */
export const MIDDLE = 0.5;

/** Foto sem medida guardada conta como se já tivesse o formato do feed. */
const ratioOf = ({ width, height }: Size) => (width > 0 && height > 0 ? width / height : FEED_RATIO);

/** O quadro de cada foto do post: uma na largura toda, ou duas lado a lado, sempre em 4:5. */
export function feedPhotos(count: number, room: number, tallest: number, gap: number): Size[] {
  const width = Math.max(0, Math.min((room - gap * (count - 1)) / count, tallest * FEED_RATIO));
  return Array.from({ length: count }, () => ({ width, height: width / FEED_RATIO }));
}

/** Para que lado a foto sobra no quadro. Em pé, sobra para cima e para baixo; deitada, para os lados; `null` quando ela já cabe certinha. */
export function spareSide(photo: Size): 'x' | 'y' | null {
  const ratio = ratioOf(photo);
  if (Math.abs(ratio / FEED_RATIO - 1) < 0.01) return null;
  return ratio < FEED_RATIO ? 'y' : 'x';
}

/** O tamanho da foto que cobre o quadro, com a sobra para fora. */
export function coverOf(photo: Size, frame: Size): Size {
  const ratio = ratioOf(photo);
  const width = Math.max(frame.width, frame.height * ratio);
  return { width, height: width / ratio };
}

/** Qual pedaço aparece, no jeito que a imagem entende: 0 é o começo da foto, 1 é o fim. */
export function positionOf(photo: Size & { focus?: number }) {
  const at = `${Math.round((photo.focus ?? MIDDLE) * 1000) / 10}%` as const;
  return spareSide(photo) === 'x' ? { left: at, top: '50%' as const } : { left: '50%' as const, top: at };
}

/** O ajuste a guardar no post: de 0 a 1, com três casas, e nada quando é o meio. */
export function focusOf({ focus, ...photo }: Size & { focus?: number }): { focus?: number } {
  if (focus === undefined || spareSide(photo) === null) return {};
  const kept = Math.round(Math.max(0, Math.min(1, focus)) * 1000) / 1000;
  return kept === MIDDLE ? {} : { focus: kept };
}

/** Onde está cada foto do post, a partir do lugar de uma delas na tela: no feed, todas têm o mesmo tamanho. */
export const besides = (from: Frame, count: number, index: number, gap: number): Frame[] =>
  Array.from({ length: count }, (_, i) => ({ ...from, x: from.x + (i - index) * (from.width + gap) }));
