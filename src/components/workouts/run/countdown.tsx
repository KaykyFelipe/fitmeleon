import { useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { WriteOn } from '@/components/onboarding/handwriting';
import { Pressable } from '@/components/pressable';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { useNow } from '@/lib/now';
import { fonts, mix, themed, TIME, useTheme } from '@/theme';

export const COUNT_MS = 3000;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** A tela vira o rosto do camaleão, e o olho dele conta. Tocar em qualquer lugar larga na hora. */
export function Countdown({ startsAt, color, onSkip }: { startsAt: number; color: string; onSkip: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduce = useReduceMotion();
  const now = useNow(100);
  const left = Math.min(COUNT_MS / 1000, Math.max(1, Math.ceil((startsAt - now) / 1000)));

  useEffect(() => {
    haptic.tap();
  }, [left]);

  const eye = Math.min(width * 0.77, height * 0.42, 340);
  const r = eye * 0.443;
  const length = 2 * Math.PI * r;
  const gone = useSharedValue(0);
  useEffect(() => {
    gone.set(withTiming(1, { duration: Math.max(0, startsAt - Date.now()), easing: Easing.linear }));
  }, [gone, startsAt]);
  const ring = useAnimatedProps(() => ({ strokeDashoffset: length * gone.get() }));

  return (
    <Pressable style={[styles.screen, { backgroundColor: color }]} onPress={onSkip} accessibilityRole="button" accessibilityLabel="Começar já">
      <Svg width={width} height={height} viewBox="0 0 390 844" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Path d="M-30 612 C90 702 270 680 420 532" stroke={colors.onColor} strokeWidth={26} fill="none" />
      </Svg>
      <View style={[styles.words, { paddingTop: insets.top + height * 0.07 }]}>
        <View style={styles.tilt}>
          <WriteOn text="prepara as pernas" size={Math.min(50, width * 0.128)} color={colors.onColor} />
        </View>
      </View>
      <View style={[styles.eye, { width: eye, height: eye, borderRadius: eye / 2, top: height * 0.415 - eye / 2 }]}>
        <View style={styles.top}>
          <Svg width={eye} height={eye}>
            <Circle cx={eye / 2} cy={eye / 2} r={r} stroke={mix(color, colors.onColor, 0.7)} strokeWidth={7} fill="none" />
            <AnimatedCircle
              cx={eye / 2} cy={eye / 2} r={r} stroke={color} strokeWidth={7} strokeLinecap="round" fill="none"
              strokeDasharray={[length, length]} animatedProps={ring}
            />
          </Svg>
        </View>
        <Animated.View key={left} entering={reduce ? undefined : ZoomIn.duration(TIME.fade)} accessibilityLiveRegion="assertive">
          <Text style={[styles.number, { fontSize: eye * 0.69, lineHeight: eye * 0.75 }]} maxFontSizeMultiplier={1}>
            {left}
          </Text>
        </Animated.View>
      </View>
      <Text style={[styles.skip, { marginBottom: insets.bottom + 40 }]}>Toque para começar já</Text>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  words: { alignItems: 'center' },
  tilt: { transform: [{ rotate: '-3deg' }] },
  eye: { position: 'absolute', backgroundColor: colors.onColor, alignItems: 'center', justifyContent: 'center' },
  /** O círculo do SVG começa na direita. Girado, ele esvazia a partir de cima. */
  top: { ...StyleSheet.absoluteFill, transform: [{ rotate: '-90deg' }] },
  number: { fontFamily: fonts.title, color: colors.text, textAlign: 'center' },
  skip: { fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 22, color: colors.onColor },
}));
