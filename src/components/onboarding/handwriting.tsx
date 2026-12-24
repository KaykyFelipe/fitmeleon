import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useReduceMotion } from '@/lib/motion';
import { fonts, useTheme } from '@/theme';

export const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Folga para o fim da última letra: a medida chega arredondada e cortaria a frase com "…". */
const SLACK = 6;

/** Texto que se escreve da esquerda para a direita. */
export function WriteOn({ text, size = 24, color: given, delay = 0 }: { text: string; size?: number; color?: string; delay?: number }) {
  const { colors } = useTheme();
  const color = given ?? colors.text;
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const p = useSharedValue(reduce ? 1 : 0);
  const textStyle = { fontFamily: fonts.handwriting, fontSize: size, lineHeight: size * 1.35, color };

  useEffect(() => {
    if (reduce || width === 0) return;
    p.set(0);
    p.set(withDelay(delay, withTiming(1, { duration: 260 + text.length * 32, easing: Easing.inOut(Easing.quad) })));
  }, [delay, p, reduce, text, width]);

  const clip = useAnimatedStyle(() => ({ width: p.get() * width }));

  return (
    <View style={styles.wrap}>
      {/* A cópia invisível reserva o espaço e é a que o leitor de tela lê. */}
      <Text style={[textStyle, styles.ghost]} numberOfLines={1} onLayout={(e) => setWidth(Math.ceil(e.nativeEvent.layout.width) + SLACK)}>
        {text}
      </Text>
      <Animated.View style={[styles.clip, clip]} aria-hidden>
        <Text style={[textStyle, { width, maxWidth: width }]} numberOfLines={1}>
          {text}
        </Text>
      </Animated.View>
    </View>
  );
}

type StrokeProps = { d: string; length: number; width: number; height: number; viewBox: string; color?: string; stroke?: number; delay?: number; duration?: number };

/** Traço que se desenha sozinho. `length` é o comprimento aproximado do caminho (para mais). */
export function DrawnStroke({ d, length, width, height, viewBox, color: given, stroke = 4, delay = 0, duration = 700 }: StrokeProps) {
  const { colors } = useTheme();
  const color = given ?? colors.text;
  const reduce = useReduceMotion();
  const p = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    if (reduce) return;
    p.set(withDelay(delay, withTiming(1, { duration, easing: Easing.inOut(Easing.cubic) })));
  }, [delay, duration, p, reduce]);

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - p.get()), strokeOpacity: p.get() > 0.01 ? 1 : 0 }));

  return (
    <Svg width={width} height={height} viewBox={viewBox} aria-hidden>
      <AnimatedPath
        d={d}
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={[length, length]}
        animatedProps={animatedProps}
      />
    </Svg>
  );
}

/** Sublinhado que termina no rabo enrolado do camaleão. */
export function TailUnderline({ width = 190, color: given, delay = 0 }: { width?: number; color?: string; delay?: number }) {
  const { colors } = useTheme();
  const color = given ?? colors.action;
  return (
    <DrawnStroke
      d="M4 22 C50 13 120 13 172 20 C196 23 206 12 197 6 C189 1 180 8 185 13 C188 16 192 14 191 11"
      length={260}
      width={width}
      height={width * 0.14}
      viewBox="0 0 208 29"
      color={color}
      delay={delay}
      duration={750}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'center' },
  ghost: { opacity: 0 },
  clip: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
});
