import { useEffect } from 'react';
import { Platform } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';

import { useReduceMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import { BODY, BODY_BOX, BODY_HEAD, BODY_REST } from '@/workouts/body-lines';
import { MUSCLE_IDS, type Muscle, type Side } from '@/workouts/muscles';

const AnimatedG = Animated.createAnimatedComponent(G);
/** Metade esquerda: espelho da direita em torno de x = 100. */
const MIRROR = 'matrix(-1 0 0 1 200 0)';
/** O contorno grosso por trás junta as partes soltas em um corpo só. */
const SKIN = 9;

type BothProps = { d: string; fill: string; stroke?: string; strokeWidth?: number; strokeLinejoin?: 'round' };
const Both = (props: BothProps) => (
  <>
    <Path {...props} />
    <Path transform={MIRROR} {...props} />
  </>
);

/** No navegador, o `onPress` do react-native-svg enche o console de avisos; o clique comum faz o mesmo. */
const press = (action: () => void): object => (Platform.OS === 'web' ? { onPress: null, onClick: action } : { onPress: action });

type ShapeProps = { d: string; color: string; delay: number; selected: boolean; onPress: () => void };

function MuscleShape({ d, color, delay, selected, onPress }: ShapeProps) {
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  const shown = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    shown.set(reduce ? 1 : withDelay(delay, withTiming(1, { duration: 450 })));
  }, [delay, reduce, shown]);
  const animatedProps = useAnimatedProps(() => ({ opacity: shown.get() }));
  return (
    <G {...press(onPress)}>
      {/* A borda transparente aumenta a área de toque dos músculos finos. */}
      <Both d={d} fill={colors.glass} stroke="transparent" strokeWidth={6} />
      <AnimatedG opacity={reduce ? 1 : 0.001} animatedProps={animatedProps}>
        <Both d={d} fill={color} />
      </AnimatedG>
      {selected && <Both d={d} fill="none" stroke={colors.text} strokeWidth={2.4} strokeLinejoin="round" />}
    </G>
  );
}

type Props = { side: Side; height: number; paint: Record<Muscle, string>; selected: Muscle | null; onPress: (muscle: Muscle) => void };

/** O corpo em linhas, de frente ou de costas, com cada músculo na cor de `paint`. As cores entram de cima para baixo. */
export function LineBody({ side, height, paint, selected, onPress }: Props) {
  const { colors } = useTheme();
  const { x, y, width, height: h } = BODY_BOX;
  const shapes = MUSCLE_IDS.flatMap((m) => BODY[side][m] ?? []);
  const skin = { fill: colors.glass, stroke: colors.glass, strokeWidth: SKIN, strokeLinejoin: 'round' } as const;
  return (
    <Svg width={(height * width) / h} height={height} viewBox={`${x} ${y} ${width} ${h}`}>
      <Path d={BODY_HEAD} {...skin} strokeWidth={3} />
      <Both d={BODY_REST} {...skin} strokeWidth={5} />
      {shapes.map((d, i) => (
        <Both key={i} d={d} {...skin} />
      ))}
      {MUSCLE_IDS.map((m, i) => {
        const d = BODY[side][m];
        return d && <MuscleShape key={m} d={d} color={paint[m]} delay={150 + i * 70} selected={selected === m} onPress={() => onPress(m)} />;
      })}
    </Svg>
  );
}
