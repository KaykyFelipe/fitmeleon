import { useEffect } from 'react';
import { Platform } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';

import { useReduceMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import { BODY, BODY_BOX, BODY_HEAD, BODY_REST, MUSCLE_IDS, type Muscle, type Side } from '@/workouts/muscles';

const AnimatedG = Animated.createAnimatedComponent(G);
/** Metade esquerda: espelho da direita em torno de x = 100. */
const MIRROR = 'matrix(-1 0 0 1 200 0)';

export type BodyColors = Partial<Record<Muscle, { color: string; level: number }>>;

type Props = {
  side: Side;
  height: number;
  colored?: BodyColors;
  selected?: Muscle | null;
  onPress?: (muscle: Muscle) => void;
  /** Pinta um músculo por vez, de cima para baixo. Sem isso, a cor vem na hora. */
  cascade?: boolean;
};

/** Metade direita e espelho da mesma forma. */
const Both = ({ d, ...props }: { d: string; fill: string; stroke?: string; strokeWidth?: number }) => (
  <>
    <Path d={d} {...props} />
    <Path d={d} transform={MIRROR} {...props} />
  </>
);

/** No navegador, o `onPress` do react-native-svg enche o console de avisos; o clique comum faz o mesmo. */
const press = (action?: () => void): object => (Platform.OS === 'web' ? { onPress: null, onClick: action } : { onPress: action });

type MuscleProps = { d: string; color?: string; level: number; delay: number; selected: boolean; onPress?: () => void };

function MuscleShape({ d, color, level, delay, selected, onPress }: MuscleProps) {
  const { colors, dark } = useTheme();
  const reduce = useReduceMotion();
  const shown = useSharedValue(reduce ? level : 0);
  useEffect(() => {
    shown.set(reduce ? level : withDelay(delay, withTiming(level, { duration: 450 })));
  }, [delay, level, reduce, shown]);
  const animatedProps = useAnimatedProps(() => ({ opacity: shown.get() }));

  return (
    <G {...press(onPress)}>
      {/* A borda transparente aumenta a área de toque dos músculos finos. */}
      <Both d={d} fill={dark ? colors.divider : colors.glass} stroke="transparent" strokeWidth={onPress ? 6 : 0} />
      {color && (
        <AnimatedG opacity={reduce ? level : 0.001} animatedProps={animatedProps}>
          <Both d={d} fill={color} />
        </AnimatedG>
      )}
      {selected && <Both d={d} fill="none" stroke={colors.text} strokeWidth={1.8} />}
    </G>
  );
}

/** O corpo de frente ou de costas. Cada músculo ganha a cor aos poucos. */
export function BodyMap({ side, height, colored = {}, selected = null, onPress, cascade = false }: Props) {
  const { colors, dark } = useTheme();
  const { x, y, width, height: h } = BODY_BOX;
  return (
    <Svg width={(height * width) / h} height={height} viewBox={`${x} ${y} ${width} ${h}`}>
      <Path d={BODY_HEAD} fill={dark ? colors.card : colors.well} />
      <Both d={BODY_REST} fill={dark ? colors.card : colors.well} />
      {MUSCLE_IDS.map((m, i) => {
        const d = BODY[side][m];
        const paint = colored[m];
        return (
          d && (
            <MuscleShape
              key={m}
              d={d}
              color={paint?.color}
              level={paint?.level ?? 0}
              delay={cascade ? 150 + i * 90 : 0}
              selected={selected === m}
              onPress={onPress && (() => onPress(m))}
            />
          )
        );
      })}
    </Svg>
  );
}
