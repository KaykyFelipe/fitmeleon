import { useEffect, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { themed, TIME, useTheme } from '@/theme';
import { useFlow } from './light';

const WIDTH = 4;
const SPARK = 46;

type Props = {
  color: string;
  on?: boolean;
  delay?: number;
  /** Cada valor novo solta um clarão que corre pelo fio. */
  spark?: number;
  style?: StyleProp<ViewStyle>;
};

/** Fio de neon em pé, na altura de quem está em volta. Usa sombra nativa: cabe um em cada post do feed. */
export function Wire({ color, on = true, delay, spark = 0, style }: Props) {
  const { core } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [height, setHeight] = useState(0);
  const filled = useFlow(on ? 1 : 0, delay);
  const run = useSharedValue(0);
  useEffect(() => {
    if (spark > 0 && !reduce) run.set(withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: TIME.trace, easing: Easing.out(Easing.quad) })));
  }, [reduce, run, spark]);

  const gas = useAnimatedStyle(() => ({ height: height * filled.get(), opacity: filled.get() > 0.01 ? 1 : 0 }), [height]);
  const light = useAnimatedStyle(
    () => ({ opacity: Math.sin(run.get() * Math.PI), transform: [{ translateY: -SPARK + run.get() * (height + SPARK / 2) }] }),
    [height],
  );
  return (
    <View style={[styles.glass, style]} onLayout={(e) => setHeight(e.nativeEvent.layout.height)} aria-hidden>
      <Animated.View style={[styles.gas, { backgroundColor: color, boxShadow: `0 0 4px ${color}, 0 0 14px ${color}99` }, gas]}>
        <View style={[styles.core, { backgroundColor: core(color) }]} />
      </Animated.View>
      <Animated.View style={[styles.spark, { boxShadow: `0 0 8px ${core(color)}, 0 0 26px 4px ${color}` }, light]} />
    </View>
  );
}

const useStyles = themed(({ colors, dark }) => ({
  glass: { width: WIDTH, borderRadius: WIDTH / 2, backgroundColor: colors.glass, pointerEvents: 'none' },
  gas: { width: WIDTH, borderRadius: WIDTH / 2, alignItems: 'center' },
  core: { flex: 1, width: 1.5, borderRadius: 1, opacity: 0.85 },
  spark: { position: 'absolute', top: 0, left: -1, width: WIDTH + 2, height: SPARK, borderRadius: 3, backgroundColor: dark ? '#ffffff' : colors.action },
}));
