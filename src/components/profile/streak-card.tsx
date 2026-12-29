import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { CountUp } from '@/components/count-up';
import { Flame } from '@/components/onboarding/art';
import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { monthGrid, MONTHS, streak } from '@/profile/stats';
import type { Activity } from '@/profile/types';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { useCard } from './card';
import { modalityLabel } from './modality-picker';
import { WhenSeen } from './seen';
import { toneOf } from '@/workouts/more-sports';

const WEEKDAYS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export function StreakCard({ activities, now }: { activities: Activity[]; now: Date }) {
  const theme = useTheme();
  const { colors } = theme;
  const card = useCard();
  const styles = useStyles();
  const reduce = useReduceMotion();
  // Meses para trás a partir do atual.
  const [back, setBack] = useState(0);
  const shown = new Date(now.getFullYear(), now.getMonth() - back, 1);
  const cells = monthGrid(activities, shown.getFullYear(), shown.getMonth(), now);
  const { days, record } = streak(activities, now);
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
            <Pressable
              style={({ pressed }) => [styles.left, pressed && styles.pressed]}
              onPress={() => router.push('/sequencia')}
              accessibilityRole="button"
              accessibilityHint="Abre a tela da Sequência">
              <View style={styles.flame}>
                {seen && (
                  <Animated.View entering={reduce ? undefined : ZoomIn.springify().damping(13)} style={days === 0 && styles.flameOff}>
                    <Flame size={56} />
                  </Animated.View>
                )}
              </View>
              <View style={styles.countBox}>{seen && <CountUp to={days} style={styles.count} />}</View>
              <Text style={styles.unit}>{plural(days, 'dia seguido', 'dias seguidos')}</Text>
              <Text style={styles.record}>
                {activities.length === 0 ? 'O primeiro treino acende a chama' : `Recorde: ${record} ${plural(record, 'dia', 'dias')}`}
              </Text>
            </Pressable>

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
                      accessibilityLabel={`Dia ${c.day}${c.today ? ', hoje' : ''}: ${c.modality ? modalityLabel(c.modality, c.sport) : 'sem treino'}`}
                      style={[
                        styles.day,
                        c.future ? styles.future : { backgroundColor: c.modality ? toneOf({ modality: c.modality, sport: c.sport }, theme) : colors.divider },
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

const useStyles = themed(({ colors }) => ({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthRow: { flexDirection: 'row', alignItems: 'center', marginRight: -12 },
  arrow: { width: MIN_TOUCH - 8, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.25 },
  month: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary },
  body: { flexDirection: 'row', gap: 16, minHeight: 176 },
  left: { width: 112, alignItems: 'center' },
  pressed: { opacity: 0.6 },
  flame: { height: 70, justifyContent: 'center' },
  flameOff: { opacity: 0.25 },
  countBox: { height: 38, alignItems: 'center' },
  count: { fontFamily: fonts.title, fontSize: 32, lineHeight: 38, color: colors.text, textAlign: 'center' },
  unit: { fontFamily: fonts.bodySemiBold, fontSize: 12, lineHeight: 17, color: colors.text, textAlign: 'center' },
  record: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.textSecondary, textAlign: 'center', marginTop: 2 },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start' },
  cell: { width: `${100 / 7}%`, height: 26, alignItems: 'center', justifyContent: 'center' },
  weekday: { textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 11, lineHeight: 26, color: colors.textSecondary },
  /** Em tela estreita encolhe, para uma não encostar na outra. */
  day: { width: '80%', maxWidth: 20, aspectRatio: 1, borderRadius: 10 },
  future: { borderWidth: 1, borderColor: colors.cardBorder },
  today: { borderWidth: 2, borderColor: colors.text },
}));
