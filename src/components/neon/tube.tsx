import type { StyleProp, ViewStyle } from 'react-native';

import { Gas, NeonCanvas, type Box } from './canvas';
import { useFlow, useLight } from './light';

export type TubeProps = {
  /** Desenho em texto SVG. */
  path: string;
  box: Box;
  width: number;
  color: string;
  on?: boolean;
  /** Quanto do traço já acendeu, de 0 a 1. */
  progress?: number;
  /** 3 em ícone, 5 em destaque. */
  stroke?: number;
  delay?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
};

/** Desenho em tubo de neon. É só imagem: quem usa escreve o que ele quer dizer. */
export function Tube({ path, box, width, color, on = true, progress = 1, stroke = 3, delay, duration, style }: TubeProps) {
  const light = useLight(on, delay);
  const filled = useFlow(progress, delay, duration);
  return (
    <NeonCanvas box={box} width={width} style={style}>
      {(unit) => <Gas path={path} color={color} stroke={stroke * unit} light={light} filled={filled} />}
    </NeonCanvas>
  );
}
