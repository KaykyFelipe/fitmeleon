import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { Chameleon } from '@/components/onboarding/chameleon';
import { useReduceMotion } from '@/lib/motion';
import { GLIDE, useTheme } from '@/theme';

const SIZE = 54;
/** Altura do camaleão, nas proporções do desenho dele. */
const TALL = Math.round(SIZE * (330 / 390));

type Props = {
  /** Ele fica da cor do que está escolhido. */
  color: string;
  look?: { x: number; y: number };
  side?: 'left' | 'right';
};

/** O camaleão do app na borda do vidro: sobe de trás dela, acompanha o que a pessoa toca e troca de cor junto. */
export function Perch({ color, look, side = 'right' }: Props) {
  const { colors } = useTheme();
  const reduce = useReduceMotion();
  const up = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) up.set(withDelay(140, withSpring(1, GLIDE)));
  }, [reduce, up]);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - up.get()) * TALL }] }));
  return (
    <View style={[styles.box, side === 'left' ? styles.left : styles.right]} aria-hidden>
      <Animated.View style={rise}>
        <Chameleon size={SIZE} color={color} background={colors.background} look={look} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // O que ainda não subiu fica cortado na linha da borda. A folga de cima é para o pulinho de quando ele troca de cor.
  box: { position: 'absolute', top: -TALL - 3, width: SIZE, height: TALL + 4, justifyContent: 'flex-end', overflow: 'hidden', pointerEvents: 'none' },
  left: { left: 30 },
  right: { right: 30 },
});
