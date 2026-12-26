import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import type { IconName } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { haptic } from '@/lib/haptics';
import { fonts, themed, useTheme } from '@/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const SIZE = 62;
const R = 29;
const LENGTH = 2 * Math.PI * R;
const HOLD_MS = 900;

type Props = { icon: IconName; label: string; onDone: () => void; onTap?: () => void };

/** Botão que só vale segurando, para um esbarrão no bolso não terminar a corrida. O leitor de tela ativa direto. */
export function HoldRing({ icon, label, onDone, onTap }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const fill = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const done = useRef(false);

  const release = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    cancelAnimation(fill);
    fill.set(withTiming(0, { duration: 180 }));
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const props = useAnimatedProps(() => ({ strokeDashoffset: LENGTH * (1 - fill.get()), strokeOpacity: fill.get() > 0.01 ? 1 : 0 }));
  return (
    <Pressable
      style={styles.box}
      onPressIn={() => {
        done.current = false;
        haptic.select();
        fill.set(withTiming(1, { duration: HOLD_MS, easing: Easing.linear }));
        timer.current = setTimeout(() => {
          done.current = true;
          haptic.success();
          onDone();
        }, HOLD_MS);
      }}
      onPressOut={release}
      onPress={() => !done.current && onTap?.()}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={() => (onTap ?? onDone)()}>
      <View style={styles.ring}>
        <View style={styles.top}>
          <Svg width={SIZE} height={SIZE}>
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.skyTrack} strokeWidth={4} fill="none" />
            <AnimatedCircle
              cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={colors.text} strokeWidth={4} strokeLinecap="round" fill="none"
              strokeDasharray={[LENGTH, LENGTH]} animatedProps={props}
            />
          </Svg>
        </View>
        <MaterialCommunityIcons name={icon} size={26} color={colors.text} />
      </View>
      <Text style={styles.label} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  box: { width: 92, alignItems: 'center', gap: 7 },
  ring: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  /** O círculo do SVG começa na direita. Girado, ele enche a partir de cima. */
  top: { ...StyleSheet.absoluteFill, transform: [{ rotate: '-90deg' }] },
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.sky, textAlign: 'center' },
}));
