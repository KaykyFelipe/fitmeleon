import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, TIME, useTheme } from '@/theme';

/** Abaixo disso o número não cabe dentro da barra e vai para cima dela. */
const ROOM = 32;
const LABEL = 22;
/** O tamanho da letra em que "9.551" e "12.340" cabem na barra, com oito delas em um celular pequeno. */
const sizeOf = (longest: number) => (longest > 5 ? 10 : longest > 4 ? 12 : 15);

export type LoadBar = { id: string; value: number; text: string; day: string; spoken: string };

type Props = { bars: LoadBar[]; height: number; color: string; onOpen: (id: string) => void };

function Column({ bar, full, size, index, last, color, onOpen }: { bar: LoadBar; full: number; size: number; index: number; last: boolean; color: string; onOpen: () => void }) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const grown = useSharedValue(0);
  useEffect(() => {
    if (!reduce) grown.set(withDelay(260 + index * 70, withTiming(1, { duration: TIME.trace, easing: Easing.out(Easing.back(1.2)) })));
  }, [grown, index, reduce]);
  const style = useAnimatedStyle(() => ({ height: Math.max(0, full * (reduce ? 1 : grown.get())) }));
  const inside = full >= ROOM;
  const text = (
    <Text style={[styles.value, { fontSize: size, color: inside ? lift(color, 0.6) : colors.onColor }]} numberOfLines={1} maxFontSizeMultiplier={1}>
      {bar.text}
    </Text>
  );
  return (
    <Pressable
      style={({ pressed }) => [styles.column, pressed && styles.pressed]}
      onPress={() => {
        haptic.tap();
        onOpen();
      }}
      accessibilityRole="button"
      accessibilityLabel={`${bar.spoken}. Ver treino`}>
      {!inside && text}
      <Animated.View style={[styles.bar, style]}>{inside && text}</Animated.View>
      <Text style={[styles.day, last && styles.now]} numberOfLines={1} maxFontSizeMultiplier={1}>
        {bar.day}
      </Text>
    </Pressable>
  );
}

/** Um treino por barra, do mais antigo ao mais novo, escuras sobre a cor da pasta. As barras começam no zero. */
export function LoadBars({ bars, height, color, onOpen }: Props) {
  const styles = useStyles();
  const top = Math.max(1, ...bars.map((b) => b.value));
  const size = sizeOf(Math.max(0, ...bars.map((b) => b.text.length)));
  return (
    <View style={[styles.row, { height }]}>
      {bars.map((bar, i) => (
        <Column key={bar.id} bar={bar} full={Math.max(4, (bar.value / top) * (height - LABEL))} size={size} index={i} last={i === bars.length - 1} color={color} onOpen={() => onOpen(bar.id)} />
      ))}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  row: { flexDirection: 'row', gap: 7 },
  column: { flex: 1, maxWidth: 72, justifyContent: 'flex-end' },
  pressed: { opacity: 0.75 },
  bar: { borderRadius: 11, backgroundColor: colors.onColor, overflow: 'hidden' },
  value: { fontFamily: fonts.title, lineHeight: 30, textAlign: 'center' },
  day: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: LABEL, textAlign: 'center', color: colors.onColor },
  now: { fontFamily: fonts.bodySemiBold },
}));
