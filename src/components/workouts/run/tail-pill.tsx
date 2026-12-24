import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { IconName } from '@/components/onboarding/controls';
import { useSvgId } from '@/components/onboarding/use-svg-id';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { fonts, mix, themed, TIME, useTheme } from '@/theme';
import type { RunKind } from '@/workouts/run-kinds';

const HEIGHT = 72;
const BASE = 358;
/** O caminho de cada tipo, em neon. São desenhados para 358 de largura e encostam na direita: todos terminam no botão redondo. */
export const TRAILS: Record<RunKind, string> = {
  run: 'M186 80 C196 44 216 34 236 44 S268 58 284 40 S306 34 330 36',
  walk: 'M184 80 C196 62 212 56 230 58 S264 62 284 50 S314 38 330 36',
  ride: 'M188 58 H232 C253 58 253 24 234 24 C215 24 215 58 236 58 H270 C291 58 291 24 272 24 C253 24 253 58 274 58 C296 58 306 38 330 36',
  hike: 'M186 80 L216 38 L230 54 L256 16 L282 52 L298 36 H330',
  trail: 'M186 80 C192 58 200 44 208 44 S220 62 228 62 S242 26 252 26 S266 56 276 56 S290 32 302 34 S318 36 330 36',
};

/** Da esquerda do botão: antes disso o caminho some, para não passar por trás das letras em celular estreito. */
const FOG = [140, 215] as const;

type Props = {
  title: string;
  text: string;
  icon: IconName;
  trail: string;
  color: string;
  width: number;
  /** Contorno forte. Sem ele, o botão é uma das opções. */
  strong?: boolean;
  /** O caminho se desenha depois de tantos milissegundos. Sem isso, já aparece pronto. */
  delay?: number;
  onPress: () => void;
};

/** Botão largo com um caminho em neon que termina no botão redondo. */
export function TailPill({ title, text, icon, trail, color, width, strong = true, delay, onPress }: Props) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const id = useSvgId('caminho');
  const still = useReduceMotion() || delay === undefined;
  const drawn = useSharedValue(0);
  useEffect(() => {
    if (!still) drawn.set(withDelay(delay ?? 0, withTiming(1, { duration: TIME.trace, easing: Easing.inOut(Easing.quad) })));
  }, [delay, drawn, still]);
  const reveal = useAnimatedStyle(() => ({ width: still ? width : width * drawn.get() }));
  const light = lift(color, 0.55);
  const viewBox = `${BASE - width} 0 ${width} ${HEIGHT}`;
  return (
    <Tap style={[styles.button, { borderColor: strong ? color : `${color}66` }]} onPress={onPress} accessibilityLabel={`${title}. ${text}`}>
      <Svg width={width} height={HEIGHT} viewBox={viewBox} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0.2">
            <Stop offset="0" stopColor={mix(color, colors.background, 0.78)} />
            <Stop offset="1" stopColor={mix(color, colors.background, 0.6)} />
          </LinearGradient>
        </Defs>
        <Rect x={BASE - width} width={width} height={HEIGHT} fill={`url(#${id})`} />
      </Svg>
      <Animated.View style={[styles.reveal, reveal]}>
        <Svg width={width} height={HEIGHT} viewBox={viewBox} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <Defs>
            {[color, light].map((c, i) => (
              <LinearGradient key={i} id={`${id}${i}`} gradientUnits="userSpaceOnUse" x1={BASE - width + FOG[0]} y1={0} x2={BASE - width + FOG[1]} y2={0}>
                <Stop offset="0" stopColor={c} stopOpacity={0} />
                <Stop offset="1" stopColor={c} stopOpacity={1} />
              </LinearGradient>
            ))}
          </Defs>
          <Path d={trail} stroke={`url(#${id}0)`} strokeOpacity={0.22} strokeWidth={16} />
          <Path d={trail} stroke={`url(#${id}0)`} strokeOpacity={0.5} strokeWidth={7} />
          <Path d={trail} stroke={`url(#${id}1)`} strokeWidth={2.5} />
        </Svg>
      </Animated.View>
      <View style={styles.words}>
        <Text style={styles.title} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {title}
        </Text>
        <Text style={styles.text} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {text}
        </Text>
      </View>
      <View style={[styles.round, { backgroundColor: color }]}>
        <MaterialCommunityIcons name={icon} size={26} color={colors.onColor} />
      </View>
    </Tap>
  );
}

const useStyles = themed(({ colors }) => ({
  button: { flexDirection: 'row', alignItems: 'center', height: HEIGHT, borderRadius: HEIGHT / 2, borderWidth: 1.5, overflow: 'hidden', backgroundColor: colors.card },
  reveal: { position: 'absolute', left: 0, top: 0, height: HEIGHT, overflow: 'hidden' },
  words: { flex: 1, paddingLeft: 22 },
  title: { fontFamily: fonts.title, fontSize: 20, lineHeight: 26, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.sky, fontVariant: ['tabular-nums'] },
  round: { width: 52, height: 52, borderRadius: 26, marginRight: 8.5, alignItems: 'center', justifyContent: 'center' },
}));
