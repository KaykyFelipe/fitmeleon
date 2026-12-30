import { requireOptionalNativeModule } from 'expo';

import type { Part, VideoEdit } from './edit';

type Made = { uri: string; width: number; height: number; durationMs: number };
type Options = Part & { startMs: number; endMs: number; muted: boolean; maxSide: number; bitrate: number };
type Native = {
  run(uri: string, options: Options): Promise<Made>;
  addListener(event: 'progress', heard: (event: { done: number }) => void): { remove(): void };
};

/** Um app instalado antes desta peça continua abrindo: só não edita vídeo. */
const native = requireOptionalNativeModule<Native>('VideoExport');
export const VIDEO_READY = native !== null;

/** Faz o arquivo que sobe: só o trecho e o pedaço escolhidos, no tamanho do celular e sem os dados da câmera. */
export async function exportVideo(uri: string, { start, end, muted }: VideoEdit, part: Part, onProgress?: (done: number) => void): Promise<Made> {
  if (!native) throw new Error('este app não tem a peça de vídeo');
  const heard = native.addListener('progress', ({ done }) => onProgress?.(done));
  try {
    return await native.run(uri, { ...part, startMs: start * 1000, endMs: end * 1000, muted, maxSide: 1280, bitrate: 4_500_000 });
  } finally {
    heard.remove();
  }
}
