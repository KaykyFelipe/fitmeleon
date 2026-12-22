import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { Flame } from '@/components/onboarding/art';
import { useReduceMotion } from '@/lib/motion';
import { monthGrid, MONTHS, streak } from '@/profile/stats';
import type { Activity } from '@/profile/types';
import { colors, fonts, MIN_TOUCH, MODALITIES } from '@/theme';
import { card } from './card';
import { modalityLabel } from './modality-picker';
import { WhenSeen } from './seen';

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

/** Sobe de 0 até o valor em 0,9 s. */
function CountUp({ to }: { to: number }) {
  const reduce = useReduceMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (reduce) return;
    let frame = 0;
    const start = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / 900);
      setValue(Math.round(to * (1 - (1 - p) ** 2)));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduce, to]);
  return <Text style={styles.count}>{reduce ? to : value}</Text>;
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export function StreakCard({ activities, now }: { activities: Activity[]; now: Date }) {
  const reduce = useReduceMotion();
  // Meses para trás a partir do atual.
  const [back, setBack] = useState(0);
  const shown = new Date(now.getFullYear(), now.getMonth() - back, 1);
  const cells = monthGrid(activities, shown.getFullYear(), shown.getMonth(), now);
  const { weeks, days, record } = streak(activities, now);
  const month = MONTHS[shown.getMonth()] + (shown.getFullYear() === now.getFullYear() ? '' : ` ${shown.getFullYear()}`);

  return (
    <View style={card.box}>
      <View style={styles.header}>
        <Text style={card.title} accessibilityRole="header">
          Sequência
        </Text>
        <View style={styles.monthRow}>
          <Pressable onPress={() => setBack(back + 1)} style={styles.arrow} accessibilityRole="button" accessibilityLabel="Mês anterior">
            <MaterialCommunityIcons name="chevron-left" size={22} color={colors.textSecondary} />
          </Pressable>
          <Text style={styles.month}>{month}</Text>
          <Pressable
            onPress={() => setBack(back - 1)}
            disabled={back === 0}
            style={[styles.arrow, back === 0 && styles.off]}
            accessibilityRole="button"
            accessibilityLabel="Próximo mês">
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
          </Pressable>
        </View>
      </View>

      <WhenSeen style={styles.body}>
        {(seen) => (
          <>
            <View style={styles.left}>
              <View style={styles.flame}>
                {seen && (
                  <Animated.View entering={reduce ? undefined : ZoomIn.springify().damping(13)} style={weeks === 0 && styles.flameOff}>
                    <Flame size={78} />
                  </Animated.View>
                )}
                <View style={styles.countBox}>{seen && <CountUp to={weeks} />}</View>
              </View>
              <Text style={styles.weeks}>{plural(weeks, 'semana', 'semanas')}</Text>
              <Text style={styles.days}>
                {activities.length === 0
                  ? 'O primeiro treino acende a chama'
                  : `${days} ${plural(days, 'dia seguido', 'dias seguidos')} · recorde ${record}`}
              </Text>
            </View>

            <View style={styles.grid}>
              {WEEKDAYS.map((d, i) => (
                <Text key={i} style={[styles.cell, styles.weekday]} aria-hidden>
                  {d}
                </Text>
              ))}
              {cells.map((c, i) => (
                <View key={`${back}-${i}`} style={styles.cell}>
                  {c && seen && (
                    <Animated.View
                      entering={reduce ? undefined : ZoomIn.delay(i * 22).duration(220)}
                      accessible={c.modality !== null || c.today}
                      accessibilityLabel={`Dia ${c.day}${c.today ? ', hoje' : ''}: ${c.modality ? modalityLabel(c.modality) : 'sem treino'}`}
                      style={[
                        styles.day,
                        c.future ? styles.future : { backgroundColor: c.modality ? MODALITIES[c.modality].color : colors.divider },
                        c.today && styles.today,
                      ]}
                    />
                  )}
                </View>
              ))}
            </View>
          </>
        )}
      </WhenSeen>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthRow: { flexDirection: 'row', alignItems: 'center', marginRight: -12 },
  arrow: { width: MIN_TOUCH - 8, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.25 },
  month: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary },
  body: { flexDirection: 'row', gap: 16, minHeight: 176 },
  left: { width: 104, alignItems: 'center' },
  flame: { height: 98, justifyContent: 'center' },
  flameOff: { opacity: 0.25 },
  countBox: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 14 },
  count: { fontFamily: fonts.title, fontSize: 28, lineHeight: 34, color: colors.onColor },
  weeks: { fontFamily: fonts.titleMedium, fontSize: 15, color: colors.text },
  days: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.textSecondary, textAlign: 'center', marginTop: 2 },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start' },
  cell: { width: `${100 / 7}%`, height: 26, alignItems: 'center', justifyContent: 'center' },
  weekday: { textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 11, lineHeight: 26, color: colors.textSecondary },
  day: { width: 20, height: 20, borderRadius: 10 },
  future: { borderWidth: 1, borderColor: colors.cardBorder },
  today: { borderWidth: 2, borderColor: colors.text },
});
