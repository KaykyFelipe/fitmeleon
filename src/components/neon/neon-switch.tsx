import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Pressable } from '@/components/pressable';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { MIN_TOUCH, SPRING, themed, TIME, useTheme } from '@/theme';

const WIDTH = 56;
const HEIGHT = 32;
const EYE = 24;
const TRAVEL = WIDTH - HEIGHT;

type Props = { value: boolean; onValueChange: (value: boolean) => void; accessibilityLabel: string; color?: string; disabled?: boolean };

/** Chave que é um olho: fechado está desligada, aberto está ligada. Pisca ao mudar. */
export function NeonSwitch({ value, onValueChange, accessibilityLabel, color: given, disabled }: Props) {
  const { colors } = useTheme();
  const color = given ?? colors.action;
  const styles = useStyles();
  const reduce = useReduceMotion();
  const on = useSharedValue(value ? 1 : 0);
  const lid = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    if (reduce) {
      on.set(value ? 1 : 0);
      lid.set(value ? 1 : 0);
      return;
    }
    on.set(withSpring(value ? 1 : 0, { ...SPRING, damping: 18 }));
    lid.set(value ? withSequence(withTiming(0, { duration: TIME.touch }), withTiming(1, { duration: TIME.fade })) : withTiming(0, { duration: TIME.fade }));
  }, [lid, on, reduce, value]);

  const track = useAnimatedStyle(() => ({ opacity: on.get() }));
  const ball = useAnimatedStyle(() => ({ transform: [{ translateX: on.get() * TRAVEL }] }));
  const open = useAnimatedStyle(() => ({ opacity: lid.get() > 0.12 ? 1 : 0, transform: [{ scaleY: Math.max(0.06, lid.get()) }] }));
  const shut = useAnimatedStyle(() => ({ opacity: lid.get() > 0.12 ? 0 : 1 }));

  return (
    <Pressable
      disabled={disabled}
      onPress={() => {
        haptic.select();
        onValueChange(!value);
      }}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      aria-checked={value}
      style={[styles.touch, disabled && styles.disabled]}>
      <View style={styles.track}>
        <Animated.View style={[styles.track, styles.lit, { borderColor: color, backgroundColor: `${color}26`, boxShadow: `0 0 14px ${color}77` }, track]} />
        <Animated.View style={[styles.eye, ball]}>
          <Animated.View style={[styles.eye, styles.fixed, { backgroundColor: color }, open]}>
            <View style={styles.pupil} />
            <View style={styles.shine} />
          </Animated.View>
          <Animated.View style={[styles.eye, styles.fixed, shut]}>
            <Svg width={EYE} height={EYE} viewBox="0 0 24 24">
              <Path d="M4 11C8 16 16 16 20 11M7 14L5.5 16.5M12 15.2V18M17 14L18.5 16.5" stroke={colors.textSecondary} strokeWidth={2} strokeLinecap="round" fill="none" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </View>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  touch: { minWidth: WIDTH, minHeight: MIN_TOUCH, justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  track: { width: WIDTH, height: HEIGHT, borderRadius: HEIGHT / 2, borderWidth: 1.5, borderColor: colors.glassStrong, justifyContent: 'center' },
  lit: { position: 'absolute', left: -1.5, top: -1.5 },
  eye: { width: EYE, height: EYE, borderRadius: EYE / 2, marginLeft: 2.5 },
  fixed: { position: 'absolute', marginLeft: 0 },
  pupil: { position: 'absolute', left: 6, top: 6, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.onColor },
  shine: { position: 'absolute', left: 13, top: 7, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.text },
}));
