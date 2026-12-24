import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';
import { useSvgId } from './use-svg-id';

/** Luz de fundo que muda de cor com a pessoa. Um véu por cima deixa só o brilho no topo. */
export function Glow({ color, strength = 0.22 }: { color: string; strength?: number }) {
  const { colors } = useTheme();
  const veil = useSvgId('veu');
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" aria-hidden>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: color,
            opacity: strength,
            transitionProperty: ['backgroundColor', 'opacity'],
            transitionDuration: 700,
          },
        ]}
      />
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id={veil} cx="50%" cy="0%" rx="95%" ry="62%">
            <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
            <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${veil})`} />
      </Svg>
    </View>
  );
}
