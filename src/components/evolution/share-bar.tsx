import { View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useFlow } from '@/components/neon';
import { themed } from '@/theme';

/** Barra deitada que cresce até a parte dela, de 0 a 1. */
export function ShareBar({ share, color, delay = 0 }: { share: number; color: string; delay?: number }) {
  const styles = useStyles();
  const flow = useFlow(share, delay);
  const fill = useAnimatedStyle(() => ({ width: `${flow.get() * 100}%` }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, fill]} />
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  track: { height: 6, borderRadius: 3, backgroundColor: colors.veil, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
}));
