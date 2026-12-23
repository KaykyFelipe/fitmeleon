import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useFlow } from '@/components/neon';
import { colors } from '@/theme';

/** Barra deitada que cresce até a parte dela, de 0 a 1. */
export function ShareBar({ share, color, delay = 0, thin = false }: { share: number; color: string; delay?: number; thin?: boolean }) {
  const flow = useFlow(share, delay);
  const fill = useAnimatedStyle(() => ({ width: `${flow.get() * 100}%` }));
  return (
    <View style={[styles.track, thin && styles.thin]}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.divider, overflow: 'hidden' },
  thin: { height: 6 },
  fill: { height: '100%', borderRadius: 5 },
});
