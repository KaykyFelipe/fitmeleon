import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { themed } from '@/theme';
import { useLight } from './light';

/** Halo em volta de um retângulo. Sombra nativa: bem mais leve que desenhar o brilho a cada quadro. */
export const halo = (color: string): ViewStyle => ({
  borderWidth: 1.5,
  borderColor: color,
  boxShadow: `0 0 4px ${color}, 0 0 18px ${color}88, 0 0 44px ${color}44, inset 0 0 12px ${color}33`,
});

type Props = { color: string; on?: boolean; delay?: number; radius?: number; style?: StyleProp<ViewStyle>; children?: ReactNode };

/** Cartão escuro cuja borda acende. */
export function GlowCard({ color, on = true, delay, radius = 20, style, children }: Props) {
  const styles = useStyles();
  const light = useLight(on, delay);
  const glow = useAnimatedStyle(() => ({ opacity: light.get() }));
  return (
    <View style={[styles.card, { borderRadius: radius }, style]}>
      <Animated.View style={[styles.border, halo(color), { borderRadius: radius }, glow]} />
      {children}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  card: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder, padding: 16, gap: 12 },
  border: { position: 'absolute', left: -1, top: -1, right: -1, bottom: -1, pointerEvents: 'none' },
}));
