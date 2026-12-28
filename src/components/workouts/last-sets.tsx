import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { Holdable } from '@/components/hold/holdable';
import type { Done, Opened } from '@/components/hold/menu';
import type { IconName } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { formatNumber } from '@/lib/format';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { fonts, mix, STAGGER, themed, useTheme } from '@/theme';
import { cardioLine, kmLabel, lastCardio } from '@/workouts/cardio';
import { findExercise } from '@/workouts/catalog';
import { count, relativeDay } from '@/workouts/describe';
import { lastTime, pastRows, type PastRow } from '@/workouts/live';
import { dropText, type PlanExercise } from '@/workouts/plans';
import { Thumb } from './thumb';

/** `combo` diz com quem ele se faz junto: "Bi-set com rosca direta". */
type Props = { exercise: PlanExercise; combo: string | null; index: number; history: Activity[]; now: Date; color: string; onOpen: () => void; menu: (opened: Opened, done: Done) => ReactNode };

/** Um exercício da ficha, com a carga e as repetições de cada série da última vez. Segurar solta ele da lista e abre as opções. */
export function LastSets({ index, onOpen, menu, ...props }: Props) {
  const reduce = useReduceMotion();
  return (
    <Animated.View entering={reduce ? undefined : FadeInUp.duration(220).delay(Math.min(index, 5) * STAGGER)}>
      <Holdable radius={26} preview={() => <Sets {...props} />} menu={menu}>
        {(row) => (
          <Tap onPress={row.tapped(onOpen)} accessibilityHint="Segure para ver as opções">
            <Sets {...props} />
          </Tap>
        )}
      </Holdable>
    </Animated.View>
  );
}

const load = (kg: number | null) => (kg ? formatNumber(kg, 2) : '–');
const spoken = ({ series, drop, kg, reps }: PastRow) =>
  `Série ${series}${drop ? ', drop-set' : ''}: ${kg === null ? 'ainda não feita, ' : kg > 0 ? `${load(kg)} quilos, ` : ''}${count(reps, 'repetição', 'repetições')}`;

function Sets({ exercise, combo, history, now, color }: Omit<Props, 'index' | 'onOpen' | 'menu'>) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  if (exercise.minutes !== undefined) return <Minutes exercise={exercise} minutes={exercise.minutes} history={history} now={now} color={color} />;
  const last = lastTime(history, exercise.name);
  const rows = pastRows(exercise, last?.sets ?? []);
  // Só com o peso do corpo, a coluna da carga seria uma fila de traços.
  const loaded = rows.some((r) => r.kg) || (!last && findExercise(exercise.name)?.equipment !== 'Peso do corpo');
  const light = lift(color, 0.45);
  const drop = dropText(exercise);
  return (
    <View style={styles.box}>
      <View style={styles.top}>
        <Thumb name={exercise.name} color={color} />
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={2}>
            {exercise.name}
          </Text>
          <Text style={styles.text}>{last ? `Última vez: ${relativeDay(last.at, now).toLowerCase()}` : 'Primeira vez'}</Text>
          {combo && <Note icon="link-variant" text={combo} color={light} />}
          {drop && <Note icon="arrow-down-bold" text={drop} color={light} />}
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
      </View>
      <View style={styles.line} aria-hidden>
        <Text style={[styles.head, styles.series]} maxFontSizeMultiplier={1.2}>
          Série
        </Text>
        {loaded && (
          <Text style={[styles.head, styles.cell]} maxFontSizeMultiplier={1.2}>
            Kg
          </Text>
        )}
        <Text style={[styles.head, styles.cell]} maxFontSizeMultiplier={1.2}>
          Reps
        </Text>
      </View>
      {rows.map((r, i) => (
        <View key={i} style={[styles.line, styles.row, i % 2 === 1 && { backgroundColor: mix(color, colors.background, 0.9) }]} accessible accessibilityLabel={spoken(r)}>
          <View style={styles.series}>
            {r.drop ? (
              <MaterialCommunityIcons name="arrow-down-bold" size={16} color={light} />
            ) : (
              <Text style={styles.number} maxFontSizeMultiplier={1.2}>
                {r.series}
              </Text>
            )}
          </View>
          {loaded && (
            <Text style={[styles.value, styles.cell, !r.kg && styles.empty]} maxFontSizeMultiplier={1.2}>
              {load(r.kg)}
            </Text>
          )}
          <Text style={[styles.value, styles.cell, r.kg === null && styles.empty]} maxFontSizeMultiplier={1.2}>
            {r.reps}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Um cardio da ficha: o tempo no lugar da tabela. */
function Minutes({ exercise, minutes, history, now, color }: Pick<Props, 'exercise' | 'history' | 'now' | 'color'> & { minutes: number }) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const last = lastCardio(history, exercise.name);
  return (
    <View style={[styles.box, styles.cardio, { backgroundColor: mix(color, colors.background, 0.9) }]}>
      <View style={[styles.top, styles.alone]}>
        <Thumb name={exercise.name} color={color} />
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={2}>
            {exercise.name}
          </Text>
          <Text style={styles.text}>{last ? `${relativeDay(last.at, now)}: ${cardioLine(last.cardio)}` : 'Primeira vez'}</Text>
        </View>
        <View>
          <Text style={[styles.minutes, { color: lift(color, 0.25) }]} maxFontSizeMultiplier={1.2}>
            {minutes}
            <Text style={styles.unit}> min</Text>
          </Text>
          {Boolean(exercise.meters) && <Text style={[styles.text, styles.end]}>{kmLabel(exercise.meters ?? 0)}</Text>}
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
      </View>
    </View>
  );
}

const Note = ({ icon, text, color }: { icon: IconName; text: string; color: string }) => {
  const styles = useStyles();
  return (
    <View style={styles.note}>
      <MaterialCommunityIcons name={icon} size={15} color={color} />
      <Text style={[styles.text, styles.noteText, { color }]}>{text}</Text>
    </View>
  );
};

const useStyles = themed(({ colors }) => ({
  box: { paddingTop: 10, paddingBottom: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, marginBottom: 6 },
  cardio: { paddingBottom: 10 },
  alone: { marginBottom: 0 },
  minutes: { fontFamily: fonts.title, fontSize: 24, lineHeight: 30, letterSpacing: -0.4, textAlign: 'right' },
  unit: { fontFamily: fonts.bodySemiBold, fontSize: 13, letterSpacing: 0 },
  end: { textAlign: 'right' },
  flex: { flex: 1, gap: 1 },
  name: { fontFamily: fonts.title, fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  note: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  noteText: { flex: 1, fontFamily: fonts.bodyMedium },
  /** De ponta a ponta. Os números da série ficam embaixo do manequim. */
  line: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  row: { minHeight: 42 },
  head: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 26, textAlign: 'center', color: colors.textSecondary },
  series: { width: 70, alignItems: 'center', justifyContent: 'center' },
  cell: { flex: 1, textAlign: 'center' },
  number: { fontFamily: fonts.title, fontSize: 17, lineHeight: 22, color: colors.text },
  value: { fontFamily: fonts.bodySemiBold, fontSize: 17, lineHeight: 22, color: colors.text, fontVariant: ['tabular-nums'] },
  empty: { color: colors.textSecondary },
}));
