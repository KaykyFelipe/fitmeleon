import { createContext, useContext, useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';

/** 1 ao avançar, -1 ao voltar: o conteúdo entra pelo lado certo. */
export const DirectionContext = createContext<1 | -1>(1);

const STAGGER = 55;

type Props = { index?: number; delay?: number; pop?: boolean; children: ReactNode; style?: StyleProp<ViewStyle> };

/** Entrada em cascata: cada item aparece um pouco depois do anterior. `pop` entra crescendo, com mola. */
export function Reveal({ index = 0, delay = 0, pop = false, children, style }: Props) {
  const reduce = useReduceMotion();
  const direction = useContext(DirectionContext);
  const p = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    if (reduce) return;
    const wait = delay + index * STAGGER;
    p.set(
      withDelay(
        wait,
        pop
          ? withSpring(1, { damping: 13, stiffness: 170 })
          : withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }),
      ),
    );
  }, [delay, index, p, pop, reduce]);

  const animated = useAnimatedStyle(() => {
    const v = p.get();
    return {
      opacity: Math.min(1, v * 1.4),
      transform: pop ? [{ scale: 0.6 + v * 0.4 }] : [{ translateX: (1 - v) * 30 * direction }, { translateY: (1 - v) * 10 }],
    };
  });

  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
