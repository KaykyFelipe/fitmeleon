import type { ImageSource } from 'expo-image';
import type { VideoPlayer } from 'expo-video';

import type { Size } from './crop';

/** No navegador, que serve só para desenvolver, os quadros saem de um vídeo escondido na página. */
export type Frame = ImageSource | string;
export type Still = Size & { uri: string; duration: number };

async function grab(uri: string, times: number[], side: number): Promise<{ list: string[]; size: Size; duration: number }> {
  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'auto';
  video.src = uri;
  await new Promise((resolve, reject) => {
    video.onloadeddata = resolve;
    video.onerror = () => reject(new Error('o vídeo não abriu'));
  });
  const scale = Math.min(1, side / Math.max(video.videoWidth, video.videoHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(video.videoWidth * scale);
  canvas.height = Math.round(video.videoHeight * scale);
  const list: string[] = [];
  for (const time of times) {
    await new Promise((resolve) => {
      video.onseeked = resolve;
      video.currentTime = Math.min(time + 0.001, video.duration);
    });
    canvas.getContext('2d')!.drawImage(video, 0, 0, canvas.width, canvas.height);
    list.push(canvas.toDataURL('image/jpeg', 0.8));
  }
  return { list, size: { width: canvas.width, height: canvas.height }, duration: video.duration };
}

export async function framesAt(player: VideoPlayer, times: number[], width: number): Promise<Frame[]> {
  const { src } = player as unknown as { src?: string | { uri?: string } };
  const uri = typeof src === 'string' ? src : src?.uri;
  return uri ? (await grab(uri, times, width * 2)).list : [];
}

export async function stillOf(uri: string, at: number): Promise<Still> {
  const { list, size, duration } = await grab(uri, [at], 1600);
  return { uri: list[0], ...size, duration };
}
