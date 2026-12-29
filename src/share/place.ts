import type { WorkoutModality } from '@/theme';
import { SHARE_MODELS, type ShareModel } from './content.ts';

/** Contas de encaixe da imagem do treino. Lógica pura; as duas dos dedos também rodam na linha da tela. */

/** A parte da foto que preenche o quadro: o que sobra é cortado por igual dos dois lados. */
export function coverRect(width: number, height: number, boxWidth: number, boxHeight: number) {
  const wide = width * boxHeight > height * boxWidth;
  const w = wide ? (height * boxWidth) / boxHeight : width;
  const h = wide ? height : (width * boxHeight) / boxWidth;
  return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h };
}

/** Escala e canto para o desenho caber inteiro, no meio da área. */
export function fitIn(width: number, height: number, boxWidth: number, boxHeight: number) {
  const scale = Math.min(boxWidth / width, boxHeight / height);
  return { scale, x: (boxWidth - width * scale) / 2, y: (boxHeight - height * scale) / 2 };
}

const SMALLEST = 0.3;
const LARGEST = 2.5;

/** Tamanho depois de abrir ou fechar os dedos. */
export function zoomed(from: number, pinch: number): number {
  'worklet';
  return Math.min(LARGEST, Math.max(SMALLEST, from * pinch));
}

/** Quanto o desenho andou, sem deixar o meio dele (`middle`) sair do quadro. */
export function inside(moved: number, middle: number, size: number): number {
  'worklet';
  return Math.min(size - middle, Math.max(-middle, moved));
}

export function stepModel(model: ShareModel, by: 1 | -1): ShareModel {
  const at = SHARE_MODELS.findIndex((m) => m.id === model) + by;
  return SHARE_MODELS[Math.min(SHARE_MODELS.length - 1, Math.max(0, at))].id;
}

const LONGEST = 2100;
/** Quantas vezes ampliar o desenho para a imagem continuar nítida quando a pessoa aumenta ela no Instagram. */
export const exportScale = (width: number, height: number) => Math.min(3, LONGEST / Math.max(width, height));

const SPORT: Record<WorkoutModality, string> = { run: 'corrida', gym: 'academia', crossfit: 'crossfit', home: 'casa', sport: 'esporte' };

export function fileName(modality: WorkoutModality, model: ShareModel, type: 'png' | 'jpg'): string {
  const { label } = SHARE_MODELS.find((m) => m.id === model)!;
  return `fitmeleon-${SPORT[modality]}-${label.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}.${type}`;
}
