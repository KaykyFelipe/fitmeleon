import { interpolateColor } from 'react-native-reanimated';

import { SHOW } from '@/theme';
import { lerp, out, part } from './pace';

/** Quanto antes de bater ela começa a cair. */
const FALL = 190;
/** Voltas no ar. O número inteiro deixa a face com o ícone para a frente no fim. */
const TURNS = 3;

/** Onde a ficha está no ar: altura, tamanho (ela chega perto da tela no alto) e ângulo do giro. */
export function flight(t: number, size: number): { up: number; scale: number; turn: number } {
  'worklet';
  const rise = out(part(t, SHOW.leap, SHOW.leap + 380));
  const fall = part(t, SHOW.land - FALL, SHOW.land) ** 2.2;
  const high = rise * (1 - fall);
  // O giro freia no alto, para dar tempo de ver o ícone, e na queda ela inclina para bater de chapa.
  const spin = 1 - (1 - part(t, SHOW.leap, SHOW.land - FALL - 40)) ** 2.4;
  const tilt = 0.55 * Math.sin(Math.PI * part(t, SHOW.land - FALL - 40, SHOW.land));
  return { up: high * size * 2.1, scale: lerp(1, 1.8, high) * lerp(0.7, 1, part(t, SHOW.leap, SHOW.leap + 120)), turn: spin * TURNS * 2 * Math.PI + tilt };
}

/** Sai branca do buraco e esfria. A cor do treino entra de uma vez, quando a ficha passa de perfil: do laranja ao azul aos poucos, ela ficaria cinza. */
export function cooled(t: number, color: string): string {
  'worklet';
  return interpolateColor(t, [SHOW.leap + 40, SHOW.leap + 170, SHOW.leap + 345, SHOW.leap + 375], ['#fffaf0', '#ffd35c', '#ff8a2e', color]);
}
