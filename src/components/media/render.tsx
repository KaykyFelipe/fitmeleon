import { drawAsPicture, Group, ImageFormat, Skia, type SkImage, type SkTypefaceFontProvider } from '@shopify/react-native-skia';

import { place, quarter, type Size } from '@/media/crop';
import { cropOf, type PhotoEdit } from '@/media/edit';
import { writeJpeg } from '@/media/file';
import { PhotoScene } from './scene';

/** O lado maior da foto que sobe. */
const LONG_SIDE = 1600;

/** Junta a foto, o corte, os desenhos e os textos em um arquivo novo. A original não muda. */
export async function renderPhoto(image: SkImage, size: Size, edit: PhotoEdit, faces: SkTypefaceFontProvider | null): Promise<Size & { uri: string }> {
  const crop = cropOf(edit, size);
  const scale = Math.min(1, LONG_SIDE / Math.max(crop.w, crop.h));
  const width = Math.max(1, Math.round(crop.w * scale));
  const height = Math.max(1, Math.round(crop.h * scale));
  const surface = Skia.Surface.Make(width, height);
  if (!surface) throw new Error('não deu para criar a imagem');
  const picture = await drawAsPicture(
    <Group transform={place({ x: 0, y: 0, width, height }, crop, edit.angle)}>
      <Group transform={quarter(edit.turns, size)}>
        <PhotoScene image={image} size={size} strokes={edit.strokes} texts={edit.texts} faces={faces} />
      </Group>
    </Group>,
    Skia.XYWHRect(0, 0, width, height),
  );
  const canvas = surface.getCanvas();
  // O JPEG não tem transparência: atrás de qualquer sobra vai o fundo do app, e não preto puro.
  canvas.clear(Skia.Color('#0b0c0d'));
  canvas.drawPicture(picture);
  surface.flush();
  return { uri: await writeJpeg(surface.makeImageSnapshot().encodeToBytes(ImageFormat.JPEG, 86)), width, height };
}
