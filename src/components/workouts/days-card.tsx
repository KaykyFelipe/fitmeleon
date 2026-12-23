import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { card } from '@/components/profile/card';
import { modalityLabel } from '@/components/profile/modality-picker';
import { WhenSeen } from '@/components/profile/seen';
import { useReduceMotion } from '@/lib/motion';
import { formatHours } from '@/profile/stats';
import type { Activity } from '@/profile/types';
import { colors, fonts, MODALITIES } from '@/theme';
import { lastDays, type Day } from '@/workouts/body-paint';

const HEIGHT = 96;
const GAP = 3;
const LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function Bar({ day, top, index, play }: { day: Day; top: number; index: number; play: boolean }) {
  const reduce = useReduceMotion();
  const total = day.parts.reduce((sum, p) => sum + p.seconds, 0);
  const full = Math.max(6 * day.parts.length + GAP * (day.parts.length - 1), (total / top) * HEIGHT);
  const grown = useSharedValue(0);
  useEffect(() => {
    if (play && !reduce) grown.set(withDelay(index * 60, withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) })));
  }, [grown, index, play, reduce]);
  const style = useAnimatedStyle(() => ({ height: full * (reduce ? 1 : grown.get()) }));
  if (total === 0) return <View style={styles.none} />;
  return (
    <Animated.View style={[styles.bar, style]}>
      {day.parts.map((p) => (
        <View key={p.modality} style={[styles.part, { flexGrow: p.seconds, backgroundColor: MODALITIES[p.modality].color }]} />
      ))}
    </Animated.View>
  );
}

/** Tempo de treino em cada um dos últimos 7 dias, na cor da modalidade. A legenda só aparece com mais de uma. */
export function DaysCard({ activities, now, color }: { activities: Activity[]; now: Date; color: string }) {
  const { days, seconds, before } = lastDays(activities, now);
  const top = Math.max(1, ...days.map((d) => d.parts.reduce((sum, p) => sum + p.seconds, 0)));
  const difference = seconds - before;
  const used = [...new Set(days.flatMap((d) => d.parts.map((p) => p.modality)))];
  const compare = before === 0 || Math.abs(difference) < 60 ? null : `${formatHours(Math.abs(difference))} a ${difference > 0 ? 'mais' : 'menos'} que nos 7 dias anteriores`;

  return (
    <WhenSeen style={card.box}>
      {(seen) => (
        <>
          <View accessible accessibilityLabel={`Tempo de treino nos últimos 7 dias: ${formatHours(seconds)}. ${compare ?? ''}`} style={styles.head}>
            <Text style={card.text}>Tempo de treino, últimos 7 dias</Text>
            <Text style={styles.total}>{formatHours(seconds)}</Text>
            {compare && <Text style={[styles.compare, { color: difference > 0 ? color : colors.textSecondary }]}>{compare}</Text>}
          </View>
          <View style={styles.bars}>
            {days.map((d, i) => (
              <View key={d.date.getTime()} style={styles.day}>
                <Bar day={d} top={top} index={i} play={seen} />
                <Text style={[styles.letter, i === days.length - 1 && styles.today]}>{LETTERS[d.date.getDay()]}</Text>
              </View>
            ))}
          </View>
          <View style={styles.legend}>
            {used.length > 1 && used.map((m) => (
              <View key={m} style={styles.key}>
                <View style={[styles.dot, { backgroundColor: MODALITIES[m].color }]} />
                <Text style={styles.keyText}>{modalityLabel(m)}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </WhenSeen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 2 },
  total: { fontFamily: fonts.title, fontSize: 28, color: colors.text },
  compare: { fontFamily: fonts.bodySemiBold, fontSize: 13 },
  bars: { flexDirection: 'row', gap: 8, height: HEIGHT + 24, alignItems: 'flex-end' },
  day: { flex: 1, gap: 6, justifyContent: 'flex-end' },
  bar: { gap: GAP, overflow: 'hidden' },
  part: { flexBasis: 0, minHeight: 4, borderRadius: 5 },
  none: { height: 4, borderRadius: 2, backgroundColor: colors.divider },
  letter: { textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18, color: colors.textSecondary },
  today: { color: colors.text },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  keyText: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
});
