import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImageSource } from 'expo-image';
import { createVideoPlayer, type VideoPlayer } from 'expo-video';

import type { Size } from './crop';

/** Um quadro do vídeo que o `Image` sabe mostrar. */
export type Frame = ImageSource | string;
export type Still = Size & { uri: string; duration: number };

const WAIT_MS = 15_000;
const SIDE = 1600;

/** O vídeo precisa estar aberto antes de dar os quadros. */
function opened(player: VideoPlayer): Promise<void> {
  if (player.status === 'readyToPlay') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const end = (error?: Error) => {
      clearTimeout(timer);
      heard.remove();
      if (error) reject(error);
      else resolve();
    };
    const timer = setTimeout(() => end(new Error('o vídeo demorou para abrir')), WAIT_MS);
    const heard = player.addListener('statusChange', ({ status, error }) => {
      if (status === 'readyToPlay') end();
      else if (status === 'error') end(new Error(error?.message ?? 'o vídeo não abriu'));
    });
  });
}

/** Os quadros da faixa, pequenos. */
export async function framesAt(player: VideoPlayer, times: number[], width: number): Promise<Frame[]> {
  await opened(player);
  return (await player.generateThumbnailsAsync(times, { maxWidth: width })) as unknown as Frame[];
}

/** Um quadro grande, em arquivo: a capa e o que aparece na ferramenta de cortar. */
export async function stillOf(uri: string, at: number): Promise<Still> {
  const player = createVideoPlayer(uri);
  try {
    await opened(player);
    const [frame] = await player.generateThumbnailsAsync(at, { maxWidth: SIDE, maxHeight: SIDE });
    const saved = await (await ImageManipulator.manipulate(frame).renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.86 });
    return { uri: saved.uri, width: saved.width, height: saved.height, duration: player.duration };
  } finally {
    player.release();
  }
}
