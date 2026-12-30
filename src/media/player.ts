import type { VideoPlayer } from 'expo-video';

/** O tocador muda por fora do React: aqui ficam os botões dele. */
export const seekTo = (player: VideoPlayer, time: number) => {
  player.currentTime = time;
};
export const mute = (player: VideoPlayer, muted: boolean) => {
  player.muted = muted;
};
/** No iPhone, mudar a velocidade de um vídeo pausado faria ele tocar. */
export const setRate = (player: VideoPlayer, rate: number) => {
  const { playing } = player;
  player.playbackRate = rate;
  if (!playing) player.pause();
};
