import type { ViewStyle } from 'react-native';

import type { Pair } from '@/workouts/move-art';

export type MoveSpriteProps = {
  /** A imagem parada, ou a primeira pose, que espera as folhas. */
  poster: Pair | null;
  /** Vazias, a figura é só a imagem parada. */
  sheets: Pair[];
  color: string;
  /** A linha do tempo de `moveFrames`. Vazia, a figura fica no quadro `rest`. */
  frames: string;
  rest: number;
  playing: boolean;
  style: ViewStyle;
};

/** O manequim desenhado pelo próprio sistema. Só no Android: no iPhone e no navegador, a figura de `move-figure.tsx` já é lisa. */
export const MoveSprite: ((props: MoveSpriteProps) => React.JSX.Element) | null = null;
