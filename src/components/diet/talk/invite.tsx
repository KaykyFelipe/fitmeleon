import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { BlurMask, Canvas, RoundedRect, SweepGradient, vec } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { LeonMini } from '@/components/leon/mini';
import { Tap } from '@/components/tap';
import type { Cue } from '@/leon/engine';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, TIME, useTheme } from '@/theme';

/** Altura do campo e do Leon dentro dele. */
const TALL = 46;
export const INVITE_LEON = 36;
/** Onde o Leon pisa: a partir da esquerda e da base do campo. */
export const INVITE_FEET = { x: 31, y: 6 };
/** Espaço embaixo do campo. */
export const INVITE_ROOM = 20;
/** A luz passa da borda. */
const GLOW = 20;
/** As cores do Leon, dando a volta na borda. */
const COLORS = ['#ff5140', '#ff9d2e', '#a071ff', '#3d8bff', '#3ecb74', '#ff5140'];
const LINES = ['posso montar sua dieta?', 'o que você gosta de comer?', 'me conta que eu monto!'];
const [LETTER_MS, ERASE_MS, STAY_MS] = [40, 12, 2400];

/** O olho acompanha o que se escreve. Ele nunca sorri aqui: deste tamanho, de olho fechado, parece sem olho. */
const WATCH: Cue[] = [{ do: 'face', face: 'calm' }, { do: 'look', x: 0.5, y: 0.2 }, { do: 'hop', at: 0.1, power: 0.3 }, { do: 'look', at: 0.7, x: 0.9, y: 0.15 }, { do: 'face', at: 1.5, face: 'wide' }, { do: 'face', at: 2.3, face: 'calm' }, { do: 'look', at: 2.6, x: 0.4, y: 0.1 }];

/** Com as pastas vazias, o convite: um campo de conversa em que o Leon puxa assunto. */
export function TalkInvite({ width, onPress }: { width: number; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const focused = useIsFocused();
  const [line, setLine] = useState(0);
  return (
    <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.swap)} style={styles.place}>
      <Edge width={width} moving={focused && !reduce} />
      <Tap style={styles.field} onPress={onPress} accessibilityLabel="Leon: posso montar sua dieta? Conversar">
        <View style={styles.leon}>
          <LeonMini size={INVITE_LEON} mood={String(line)} cues={WATCH} />
        </View>
        {reduce ? <Text style={styles.text} numberOfLines={1} maxFontSizeMultiplier={1.1}>{LINES[0]}</Text> : <Typed moving={focused} line={line} onLine={setLine} />}
        <View style={styles.send}>
          <MaterialCommunityIcons name="arrow-up" size={19} color={colors.background} />
        </View>
      </Tap>
    </Animated.View>
  );
}

/** A frase se escreve, espera e se apaga. */
function Typed({ moving, line, onLine }: { moving: boolean; line: number; onLine: (line: number) => void }) {
  const styles = useStyles();
  const [shown, setShown] = useState(0);
  const [erasing, setErasing] = useState(false);
  const text = LINES[line]!;
  useEffect(() => {
    if (!moving) return;
    const full = !erasing && shown === text.length;
    const timer = setTimeout(() => {
      if (full) setErasing(true);
      else if (!erasing) setShown(shown + 1);
      else if (shown > 0) setShown(shown - 1);
      else {
        setErasing(false);
        onLine((line + 1) % LINES.length);
      }
    }, full ? STAY_MS : erasing ? ERASE_MS : LETTER_MS);
    return () => clearTimeout(timer);
  }, [erasing, line, moving, onLine, shown, text]);
  return (
    <Text style={styles.text} numberOfLines={1} maxFontSizeMultiplier={1.1}>
      {text.slice(0, shown)}
      <Text style={styles.cursor}>|</Text>
    </Text>
  );
}

/** A borda acesa, com as cores correndo em volta. */
function Edge({ width, moving }: { width: number; moving: boolean }) {
  const { colors, dark } = useTheme();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    turn.set(0);
    turn.set(withRepeat(withTiming(Math.PI * 2, { duration: 6000, easing: Easing.linear }), -1));
    return () => cancelAnimation(turn);
  }, [moving, turn]);
  const transform = useDerivedValue(() => [{ rotate: turn.get() }]);
  const center = vec(GLOW + width / 2, GLOW + TALL / 2);
  const box = { x: GLOW + 1, y: GLOW + 1, width: width - 2, height: TALL - 2, r: TALL / 2 - 1 };
  const sweep = <SweepGradient c={center} origin={center} colors={COLORS} transform={transform} />;
  return (
    <Canvas style={{ ...place.edge, width: width + GLOW * 2 }} aria-hidden>
      <RoundedRect {...box} style="stroke" strokeWidth={7} opacity={dark ? 0.6 : 0.4}>
        {sweep}
        <BlurMask blur={8} style="normal" />
      </RoundedRect>
      <RoundedRect {...box} color={dark ? '#121416' : colors.background} />
      <RoundedRect {...box} style="stroke" strokeWidth={2}>
        {sweep}
      </RoundedRect>
    </Canvas>
  );
}

const place = StyleSheet.create({
  edge: { position: 'absolute', left: -GLOW, top: -GLOW, height: TALL + GLOW * 2, pointerEvents: 'none' },
});
const useStyles = themed(({ colors, modalities }) => ({
  place: { height: TALL, marginBottom: INVITE_ROOM },
  field: { height: TALL, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 62, paddingRight: 7 },
  leon: { position: 'absolute', left: INVITE_FEET.x - (INVITE_LEON * 1.7) / 2, bottom: INVITE_FEET.y - INVITE_LEON * 1.6 * 0.08, pointerEvents: 'none' },
  text: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 20, color: colors.text },
  cursor: { color: modalities.meal.color },
  send: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.text },
}));
