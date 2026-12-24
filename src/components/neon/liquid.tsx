import { Group, Path } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Easing, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import type { StyleProp, ViewStyle } from 'react-native';

import { useReduceMotion } from '@/lib/motion';
import { mix, TIME, useTheme } from '@/theme';
import { Gas, NeonCanvas, type Box } from './canvas';
import { useFlow, useLight } from './light';

/** Onda larga o bastante para andar um período sem mostrar o fim. */
function wave(width: number, height: number): string {
  const period = width;
  const top = Array.from({ length: 6 }, (_, i) => `q${period / 4} ${(i % 2 ? 1 : -1) * width * 0.09} ${period / 2} 0`).join('');
  return `M${-period} 0${top}V${height * 1.2}H${-period}Z`;
}

type Props = {
  /** Contorno do recipiente, em texto SVG. */
  path: string;
  box: Box;
  width: number;
  color: string;
  /** Quanto está cheio, de 0 a 1. */
  level: number;
  on?: boolean;
  delay?: number;
  style?: StyleProp<ViewStyle>;
};

/** Recipiente de vidro que enche. A onda aparece enquanto sobe e depois descansa. */
export function Liquid({ path, box, width, color, level, on = true, delay = 0, style }: Props) {
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  const light = useLight(on, delay);
  const full = Math.min(1, Math.max(0, level));
  const height = useFlow(on ? full : 0, delay, TIME.trace * 1.6);
  const phase = useSharedValue(0);
  const swell = useSharedValue(0);
  const [x, y, w, h] = box;
  const [surface] = useState(() => wave(w, h));

  useEffect(() => {
    if (reduce) return;
    phase.set(withRepeat(withTiming(1, { duration: 1600, easing: Easing.linear }), 3));
    swell.set(1);
    swell.set(withTiming(0.18, { duration: 4200, easing: Easing.out(Easing.quad) }));
  }, [full, phase, reduce, swell]);

  const transform = useDerivedValue(() => [
    { translateX: x + (phase.get() % 1) * w },
    { translateY: y + h * (1 - height.get()) },
    { scaleY: reduce ? 0.18 : swell.get() },
  ]);
  // A onda achata, mas o corpo do líquido continua cheio até o fundo.
  const body = useDerivedValue(() => {
    const top = y + h * (1 - height.get()) + 0.5;
    return `M${x} ${top}H${x + w}V${y + h}H${x}Z`;
  });

  return (
    <NeonCanvas box={box} width={width} style={style}>
      {(unit) => (
        <>
          <Group clip={path}>
            <Path path={path} color={colors.card} />
            {full > 0 && (
              // Escuro o suficiente para um número branco continuar legível por cima.
              <Group color={mix(color, colors.background, 0.55)}>
                <Group transform={transform}>
                  <Path path={surface} />
                </Group>
                <Path path={body} />
              </Group>
            )}
          </Group>
          <Gas path={path} color={color} stroke={3 * unit} light={light} />
        </>
      )}
    </NeonCanvas>
  );
}
