import { settle, turned, whole, type Crop, type RatioId, type Size } from './crop.ts';
import type { Trim } from './trim.ts';

/**
 * O que a pessoa fez em uma foto ou em um vídeo. É só uma lista de pedidos: o arquivo original fica guardado enquanto o post
 * não sai, e reabrir o editor continua de onde parou ou volta ao começo.
 */

export type Stroke = { id: string; d: string; color: string; width: number; erase: boolean };
export type FontId = 'SpaceGrotesk_700Bold' | 'Anton_400Regular' | 'BebasNeue_400Regular' | 'PlayfairDisplay_700Bold' | 'Pacifico_400Regular' | 'CaveatBrush_400Regular';
/** Lugar, tamanho e giro são da foto original: cortar ou virar depois leva o texto junto. */
export type TextMark = { id: string; text: string; font: FontId; color: string; size: number; x: number; y: number; turn: number; room: number };

export type Shape = { turns: number; angle: number; ratio: RatioId; base: Crop | null };
export type PhotoEdit = Shape & { strokes: Stroke[]; texts: TextMark[] };

export const NO_SHAPE: Shape = { turns: 0, angle: 0, ratio: 'free', base: null };
export const NO_EDIT: PhotoEdit = { ...NO_SHAPE, strokes: [], texts: [] };

export const cropOf = ({ base, angle, turns }: Shape, size: Size): Crop => {
  const now = turned(size, turns);
  return settle(base ?? whole(now), now, angle);
};
export function shaped(shape: Shape, size: Size): boolean {
  if (shape.turns % 4 !== 0 || shape.angle !== 0) return true;
  const crop = cropOf(shape, size);
  return Math.abs(crop.w - size.width) > 1 || Math.abs(crop.h - size.height) > 1;
}
export const edited = (edit: PhotoEdit, size: Size) => shaped(edit, size) || edit.texts.length > 0 || edit.strokes.some((s) => !s.erase);

/** Um traço liso pelos pontos do dedo: cada ponto puxa a curva, e ela passa no meio deles. */
export function strokeStart(x: number, y: number): string {
  'worklet';
  // O pedaço mínimo faz um toque parado virar uma bolinha.
  return `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + 0.1).toFixed(1)} ${y.toFixed(1)}`;
}
export function strokeTo(from: { x: number; y: number }, to: { x: number; y: number }): string {
  'worklet';
  return `Q${from.x.toFixed(1)} ${from.y.toFixed(1)} ${((from.x + to.x) / 2).toFixed(1)} ${((from.y + to.y) / 2).toFixed(1)}`;
}

/** O pedaço do quadro do vídeo que fica, de 0 a 1. */
export type Part = { x: number; y: number; width: number; height: number };
export const FULL: Part = { x: 0, y: 0, width: 1, height: 1 };
export const partOf = ({ cx, cy, w, h }: Crop, { width, height }: Size): Part => ({ x: (cx - w / 2) / width, y: (cy - h / 2) / height, width: w / width, height: h / height });

type Picture = Size & { uri: string };
/** A capa é um segundo do vídeo ou uma foto da galeria. Sem escolha, é o primeiro quadro do trecho. */
export type Cover = { at: number } | { picture: Picture } | null;
export type VideoEdit = Trim & { muted: boolean; shape: Shape; cover: Cover };
