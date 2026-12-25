import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** A chama das outras telas: o desenho vai de 12 a 88 na largura e de 4 a 116 na altura. */
export const FLAME = {
  outer: 'M54 4 C60 28 88 42 88 76 C88 101 71 116 50 116 C29 116 12 101 12 77 C12 58 23 48 29 34 C34 44 37 49 43 51 C50 38 47 20 54 4 Z',
  inner: 'M51 58 C55 71 69 77 69 92 C69 105 61 112 50 112 C39 112 31 105 31 93 C31 82 38 78 41 69 C45 73 48 72 51 58 Z',
  width: 76,
  height: 112,
};

/** Meio do bojo da chama: é em volta dele que ela se forma e cresce. */
export const HEART = { x: 50, y: 80 };

export const DAY_ROW = 100;

/** O letreiro, em partes do tamanho do número: o texto em duas linhas ao lado, da altura dele. */
export const SIGN = { text: 0.34, line: 0.45, gap: 0.15 };
/** Largura do texto do letreiro ("seguidas") e de um algarismo largo. */
const WORD = 1.5;
const DIGIT = 0.65;

/** Quanto o cartão leva para subir. */
export const RISE = 400;

export type Place = ReturnType<typeof usePlace>;

/** Onde fica cada peça. O desenho por cima da tela precisa saber antes, então nada aqui espera a tela medir. */
export function usePlace(target: number, digits: number) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const side = Math.max(20, (width - 420) / 2);
  const foot = insets.bottom + 124;
  const inner = width - side * 2 - 20;
  const number = Math.floor(Math.min(92, height * 0.12, (width - side * 2) / (digits * DIGIT + SIGN.gap + WORD)));
  // Tudo menos a chama tem altura certa. Ela fica com o que sobra, até um limite.
  const others = 16 + number + 24 + DAY_ROW + 74;
  const free = height - insets.top - 20 - foot - others;
  const flame = Math.round(Math.max(56, Math.min(210, width * 0.52, (free * FLAME.width) / FLAME.height)));
  const flameTall = (flame * FLAME.height) / FLAME.width;
  const flameTop = insets.top + 20 + Math.max(0, (free - flameTall) * 0.5);
  const sign = flameTop + flameTall + 16;
  const card = sign + number + 24;
  const column = (i: number) => side + 10 + (inner / 7) * (i + 0.5);
  // As bolinhas encolhem em tela estreita, para uma não encostar na outra.
  const ball = { x: column(target), y: card + 62, size: Math.min(34, Math.floor(inner / 7 - 7)) };
  return {
    width, height, side, flame, flameTall, flameTop, number, sign, card, ball,
    words: card + DAY_ROW + 18,
    foot: insets.bottom + 14,
    hero: Math.min(210, width * 0.54, height * 0.3),
  };
}
