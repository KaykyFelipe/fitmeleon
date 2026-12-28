import { FilterMode, ImageFormat, MipmapMode, Skia, type SkImage } from '@shopify/react-native-skia';

import { FRAME, type Drawn } from './draw';
import { coverRect, exportScale } from './place';

/** Onde a pessoa deixou o treino em cima da foto: quanto andou, nas medidas do quadro, e o tamanho. */
export type Spot = { x: number; y: number; scale: number };
export type Shot = { bytes: Uint8Array<ArrayBufferLike>; type: 'png' | 'jpg' };

const surfaceOf = (width: number, height: number) => {
  const surface = Skia.Surface.Make(width, height);
  if (!surface) throw new Error('não deu para criar a imagem');
  return surface;
};

/** Só o treino, com fundo transparente de verdade. */
export function renderAlone({ picture, width, height, bleed }: Drawn): Shot {
  const w = width + bleed * 2;
  const h = height + bleed * 2;
  const scale = exportScale(w, h);
  const surface = surfaceOf(Math.round(w * scale), Math.round(h * scale));
  const canvas = surface.getCanvas();
  canvas.scale(scale, scale);
  canvas.translate(bleed, bleed);
  canvas.drawPicture(picture);
  surface.flush();
  return { bytes: surface.makeImageSnapshot().encodeToBytes(ImageFormat.PNG, 100), type: 'png' };
}

/** O treino em cima da foto, no tamanho dos Stories. */
export function renderOnPhoto({ picture, width, height, x, y }: Drawn, photo: SkImage, spot: Spot): Shot {
  const surface = surfaceOf(FRAME.width, FRAME.height);
  const canvas = surface.getCanvas();
  const from = coverRect(photo.width(), photo.height(), FRAME.width, FRAME.height);
  canvas.drawImageRectOptions(photo, Skia.XYWHRect(from.x, from.y, from.width, from.height), Skia.XYWHRect(0, 0, FRAME.width, FRAME.height), FilterMode.Linear, MipmapMode.Linear);
  canvas.translate(x + spot.x + width / 2, y + spot.y + height / 2);
  canvas.scale(spot.scale, spot.scale);
  canvas.translate(-width / 2, -height / 2);
  canvas.drawPicture(picture);
  surface.flush();
  return { bytes: surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, 92), type: 'jpg' };
}
