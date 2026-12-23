import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp, type SharedValue } from 'react-native-reanimated';

import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { colors, fonts, mix, STAGGER } from '@/theme';
import { count, relativeDay } from '@/workouts/describe';
import { lastTime } from '@/workouts/live';
import type { PlanExercise } from '@/workouts/plans';
import { Thumb } from './exercise-picker';

/** Os papéis saem primeiro; depois os cartões descem de dentro da pasta. */
const AFTER_PAPERS = 520;

type Props = { exercise: PlanExercise; index: number; history: Activity[]; now: Date; color: string; clock: SharedValue<number>; onOpen: () => void };

/** Um exercício da ficha com cada série da última vez: a carga em cima, as repetições embaixo. */
export function LastSets({ exercise, index, history, now, color, clock, onOpen }: Props) {
  const reduce = useReduceMotion();
  const last = lastTime(history, exercise.name);
  const plan = `${count(exercise.sets, 'série', 'séries')} de ${exercise.reps}`;
  const soft = mix(color, colors.background, 0.82);
  const loaded = last?.sets.some((s) => s.kg > 0);
  const load = (kg: number) => (kg > 0 ? kg.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '–');
  return (
    <Animated.View entering={reduce ? undefined : FadeInUp.duration(320).delay(AFTER_PAPERS + Math.min(index, 5) * STAGGER)}>
      <Tap style={[styles.card, { borderColor: mix(color, colors.background, 0.72) }]} onPress={onOpen}>
        <View style={styles.top}>
          <Thumb name={exercise.name} color={color} clock={clock} />
          <View style={styles.flex}>
            <Text style={styles.name} numberOfLines={2}>
              {exercise.name}
            </Text>
            <Text style={styles.text}>{last ? `${plan} · Última vez: ${relativeDay(last.at, now).toLowerCase()}` : `${plan} · Primeira vez`}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
        </View>
        {last && (
          <View style={styles.sets}>
            {last.sets.map((s, i) => (
              <View
                key={i} style={[styles.set, { backgroundColor: soft }]} accessible
                accessibilityLabel={`Série ${i + 1}: ${s.kg > 0 ? `${load(s.kg)} quilos, ` : ''}${count(s.reps, 'repetição', 'repetições')}`}>
                {loaded && (
                  <Text style={styles.load} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                    {load(s.kg)}
                    {s.kg > 0 && <Text style={styles.unit}> kg</Text>}
                  </Text>
                )}
                <Text style={loaded ? styles.reps : styles.load} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                  {loaded ? `× ${s.reps}` : `${s.reps} reps`}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Tap>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 26, borderWidth: 1.5, backgroundColor: '#131218', padding: 10, gap: 8 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1, gap: 1 },
  name: { fontFamily: fonts.title, fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  sets: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  /** Quatro por linha; com mais séries, a linha de baixo continua no mesmo tamanho. */
  set: { flexBasis: '21%', flexGrow: 1, maxWidth: '23.5%', minHeight: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingVertical: 5 },
  load: { fontFamily: fonts.title, fontSize: 16, lineHeight: 20, color: colors.text },
  unit: { fontFamily: fonts.bodyMedium, fontSize: 12, color: '#b9b3c9' },
  reps: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: '#b9b3c9' },
});
