import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import type { Box } from './canvas';
import { Liquid } from './liquid';
import { Tube } from './tube';

/** Mesma chama do onboarding, só o contorno. */
const FLAME =
  'M54 4C60 28 88 42 88 76C88 101 71 116 50 116C29 116 12 101 12 77C12 58 23 48 29 34C34 44 37 49 43 51C50 38 47 20 54 4Z';
const BOX: Box = [12, 4, 76, 112];

type Props = {
  width?: number;
  color?: string;
  on?: boolean;
  /** Com nível, a chama enche de líquido. Sem ele, é só o contorno. */
  level?: number;
  delay?: number;
  /** Número no bojo da chama. */
  children?: ReactNode;
};

/** Chama em neon. Acesa, ela tremula; apagada, é só vidro. */
export function Flame({ width = 96, color: given, on = true, level, delay, children }: Props) {
  const { modalities } = useTheme();
  const color = given ?? modalities.meal.color;
  const reduce = useReduceMotion();
  const sway = useSharedValue(0);
  const alive = on && !reduce;
  useEffect(() => {
    sway.set(alive ? withRepeat(withTiming(1, { duration: 620, easing: Easing.inOut(Easing.sin) }), -1, true) : withTiming(0));
  }, [alive, sway]);
  const flicker = useAnimatedStyle(() => ({
    transformOrigin: '50% 100%',
    transform: [{ scaleY: 1 + sway.get() * 0.035 }, { rotate: `${(sway.get() - 0.5) * (alive ? 2 : 0)}deg` }],
  }));
  const shape = { path: FLAME, box: BOX, width, color, on, delay };

  return (
    <View style={{ width, height: (width * BOX[3]) / BOX[2] }}>
      <Animated.View style={flicker}>{level === undefined ? <Tube {...shape} stroke={3.5} /> : <Liquid {...shape} level={level} />}</Animated.View>
      <View style={styles.inside}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({ inside: { ...StyleSheet.absoluteFill, top: '34%', alignItems: 'center', justifyContent: 'center' } });
