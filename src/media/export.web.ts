import type { Part, VideoEdit } from './edit';

/** No navegador, que serve só para desenvolver, o vídeo sobe como veio. */
export const VIDEO_READY = true;

export async function exportVideo(uri: string, { start, end }: VideoEdit, part: Part, onProgress?: (done: number) => void) {
  onProgress?.(1);
  return { uri, width: Math.round(720 * part.width), height: Math.round(1280 * part.height), durationMs: (end - start) * 1000 };
}
