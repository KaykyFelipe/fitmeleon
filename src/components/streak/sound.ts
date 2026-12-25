import { setAudioModeAsync, useAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useCallback, useMemo } from 'react';

import { SHOW } from '@/theme';

/** Sons próprios, feitos por ferramentas/sons/gerar.py nos tempos de SHOW. */
const PARTY = require('@/assets/sounds/sequencia-festa.m4a');
const FLAME = require('@/assets/sounds/sequencia-chama.m4a');
const DAY = require('@/assets/sounds/sequencia-dia.m4a');
/** No som do dia, a brasa voa antes; a conquista começa aqui. */
const CHIME_S = (SHOW.land - SHOW.ember) / 1000;

/** Som é um extra: se o celular não tocar, a festa segue igual. */
const start = async (player: AudioPlayer, at = 0) => {
  try {
    await player.seekTo(at);
    player.play();
  } catch {}
};
const stop = (player: AudioPlayer) => {
  try {
    player.pause();
  } catch {}
};

/** O som da festa. Respeita o modo silencioso do iPhone e não para a música que a pessoa está ouvindo. */
export function useShowSound() {
  const party = useAudioPlayer(PARTY);
  const flame = useAudioPlayer(FLAME);
  const day = useAudioPlayer(DAY);
  const ready = useCallback(() => setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {}), []);
  return useMemo(
    () => ({
      /** A abertura: a cena inteira ou só a chama. */
      open: (full: boolean) => void ready().then(() => start(full ? party : flame)),
      /** A brasa salta, a ficha gira e bate no lugar. */
      day: () => void start(day),
      /** Só a conquista, para quem pulou a cena ou pediu menos movimento. */
      chime: () => void ready().then(() => start(day, CHIME_S)),
      hush: () => [party, flame, day].forEach(stop),
    }),
    [day, flame, party, ready],
  );
}
