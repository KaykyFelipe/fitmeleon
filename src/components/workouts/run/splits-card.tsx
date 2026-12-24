import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { TailUnderline, WriteOn } from '@/components/onboarding/handwriting';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, TIME, useTheme } from '@/theme';
import { rateText, rateUnit } from '@/workouts/run';
import type { RunKind } from '@/workouts/run-kinds';

const HEIGHT = 126;
const MIN_BAR = 48;
const GAP = 7;
const SIDE = 16;
/** Barra mais baixa em que o tempo ainda cabe dentro. */
const LOW = 34;

function Bar({ rate, km, height, width, best, color, index }: { rate: string; km: number; height: number; width: number; best: boolean; color: string; index: number }) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const grown = useSharedValue(0);
  useEffect(() => {
    if (!reduce) grown.set(withDelay(200 + Math.min(index, 8) * 70, withTiming(1, { duration: TIME.trace, easing: Easing.out(Easing.back(1.2)) })));
  }, [grown, index, reduce]);
  const style = useAnimatedStyle(() => ({ height: Math.max(0, height * (reduce ? 1 : grown.get())) }));
  return (
    <View style={[styles.column, { width }]} accessible accessibilityLabel={`Quilômetro ${km}: ${rate}${best ? ', o mais rápido' : ''}`}>
      <Animated.View style={[styles.bar, best && styles.best, style]}>
        <Text style={[styles.time, { color: best ? colors.onColor : lift(color, 0.6) }]} maxFontSizeMultiplier={1}>
          {rate}
        </Text>
      </Animated.View>
      <Text style={styles.km} maxFontSizeMultiplier={1}>
        km {km}
      </Text>
    </View>
  );
}

/** Uma barra por quilômetro, pela velocidade: começa do zero, e a mais rápida é a mais alta, em destaque. */
export function SplitsCard({ kind, splits, color, record = false }: { kind: RunKind; splits: number[]; color: string; record?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [room, setRoom] = useState(0);
  if (splits.length === 0) return null;
  const fastest = Math.min(...splits);
  const width = Math.max(MIN_BAR, (room - SIDE * 2 - GAP * (splits.length - 1)) / splits.length);
  return (
    <View style={[styles.card, { backgroundColor: color }]}>
      <View style={styles.head}>
        <View style={styles.flex}>
          <Text style={styles.title} accessibilityRole="header">
            Cada quilômetro
          </Text>
          <Text style={styles.text}>
            {kind === 'ride' && `Em ${rateUnit(kind)}. `}
            {splits.length > 1 ? 'Barra mais alta, km mais rápido' : 'O próximo já dá para comparar'}
          </Text>
        </View>
        {record && (
          <View style={styles.record}>
            <WriteOn text="recorde!" size={30} color={colors.onColor} delay={900} />
            <TailUnderline width={84} color={colors.onColor} delay={1200} />
          </View>
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} onLayout={(e) => setRoom(e.nativeEvent.layout.width)} contentContainerStyle={styles.bars}>
        {room > 0 &&
          splits.map((s, i) => (
            <Bar key={i} rate={rateText(kind, s)} km={i + 1} index={i} width={Math.min(width, 96)} height={Math.max(LOW, (fastest / s) * HEIGHT)} best={splits.length > 1 && i === splits.indexOf(fastest)} color={color} />
          ))}
      </ScrollView>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  card: { borderRadius: 28, paddingVertical: 16, gap: 14 },
  head: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 20 },
  flex: { flex: 1 },
  title: { fontFamily: fonts.title, fontSize: 20, lineHeight: 26, color: colors.onColor },
  text: { fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 18, color: colors.onColor },
  record: { alignItems: 'center', transform: [{ rotate: '-5deg' }], marginRight: -4 },
  bars: { flexGrow: 1, alignItems: 'flex-end', gap: GAP, paddingHorizontal: SIDE, minHeight: HEIGHT + 22 },
  column: { gap: 5 },
  bar: { borderRadius: 13, backgroundColor: colors.onColor, overflow: 'hidden' },
  best: { backgroundColor: colors.text },
  time: { fontFamily: fonts.title, fontSize: 15, lineHeight: 20, marginTop: 8, textAlign: 'center' },
  km: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 16, color: colors.onColor, textAlign: 'center' },
}));
