import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useFlow } from '@/components/neon';

/** Barra deitada que cresce até a parte dela, de 0 a 1. */
export function ShareBar({ share, color, delay = 0 }: { share: number; color: string; delay?: number }) {
  const flow = useFlow(share, delay);
  const fill = useAnimatedStyle(() => ({ width: `${flow.get() * 100}%` }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255, 255, 255, 0.08)', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
});
