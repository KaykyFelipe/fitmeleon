import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import type { Size } from '@/media/crop';
import { cropOf, FULL, NO_SHAPE, partOf, shaped, type Part, type VideoEdit } from '@/media/edit';
import { stillOf } from '@/media/frames';
import { firstTrim } from '@/media/trim';

type Picture = Size & { uri: string };
/** Vídeo escolhido: o arquivo como saiu da galeria e o que a pessoa pediu para fazer com ele. */
export type LocalVideo = Size & { uri: string; duration: number; edit: VideoEdit };

/** Abre o vídeo só para saber o tamanho, a duração e o primeiro quadro, que já serve de capa. */
export async function openVideo(asset: Pick<ImagePicker.ImagePickerAsset, 'uri' | 'duration'>): Promise<{ video: LocalVideo; cover: Picture }> {
  const { uri, width, height, duration } = await stillOf(asset.uri, 0);
  const seconds = duration > 0 ? duration : (asset.duration ?? 0) / 1000;
  if (!(seconds > 0)) throw new Error('vídeo sem duração');
  return { video: { uri: asset.uri, width, height, duration: seconds, edit: { ...firstTrim(seconds), muted: false, shape: NO_SHAPE, cover: null } }, cover: { uri, width, height } };
}

export const partFor = ({ edit, width, height }: LocalVideo): Part => (shaped(edit.shape, { width, height }) ? partOf(cropOf(edit.shape, { width, height }), { width, height }) : FULL);

/** A capa no mesmo corte do vídeo. A foto da galeria perde as sobras dos lados para ter o formato dele. */
export async function makeCover(video: LocalVideo): Promise<Picture> {
  const { edit } = video;
  const mine = edit.cover && 'picture' in edit.cover ? edit.cover.picture : null;
  const from = mine ?? (await stillOf(video.uri, edit.cover && 'at' in edit.cover ? edit.cover.at : edit.start));
  const part = partFor(video);
  const ratio = (video.width * part.width) / (video.height * part.height);
  const width = Math.min(from.width, from.height * ratio);
  const area = mine
    ? { x: (from.width - width) / 2, y: (from.height - width / ratio) / 2, width, height: width / ratio }
    : { x: part.x * from.width, y: part.y * from.height, width: part.width * from.width, height: part.height * from.height };
  if (!mine && part === FULL) return { uri: from.uri, width: from.width, height: from.height };
  const originX = Math.max(0, Math.floor(area.x));
  const originY = Math.max(0, Math.floor(area.y));
  const work = ImageManipulator.manipulate(from.uri).crop({
    originX, originY, width: Math.max(1, Math.min(from.width - originX, Math.floor(area.width))), height: Math.max(1, Math.min(from.height - originY, Math.floor(area.height))),
  });
  const saved = await (await work.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.86 });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}

/** Uma foto da galeria para a capa. Refeita, sem os dados da câmera, como toda foto do app. */
export async function pickCover(): Promise<Picture | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], exif: false, quality: 1 });
  if (result.canceled) return null;
  const { uri, width, height } = result.assets[0];
  const work = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > 1600) work.resize(width > height ? { width: 1600 } : { height: 1600 });
  const saved = await (await work.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.86 });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}
