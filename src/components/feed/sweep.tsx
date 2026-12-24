import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { TIME, useTheme } from '@/theme';

/** A linha de luz que desce a tela uma vez quando a pessoa posta: o mural acende. */
export function Sweep({ color, onEnd }: { color: string; onEnd: () => void }) {
  const { core } = useTheme();
  const { height } = useWindowDimensions();
  const at = useSharedValue(0);
  useEffect(() => {
    at.set(withTiming(1, { duration: TIME.trace, easing: Easing.inOut(Easing.cubic) }, (done) => done && scheduleOnRN(onEnd)));
  }, [at, onEnd]);
  const line = useAnimatedStyle(() => ({ opacity: Math.min(1, (1 - at.get()) * 5), transform: [{ translateY: at.get() * height }] }), [height]);
  return <Animated.View style={[styles.line, { backgroundColor: core(color), boxShadow: `0 0 10px 1px ${color}, 0 0 60px 18px ${color}88` }, line]} aria-hidden />;
}

const styles = StyleSheet.create({
  line: { position: 'absolute', top: 0, left: 0, right: 0, height: 3, zIndex: 2, pointerEvents: 'none' },
});
