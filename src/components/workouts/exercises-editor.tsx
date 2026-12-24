import { Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useCard } from '@/components/profile/card';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { fonts, themed } from '@/theme';
import { sameName } from '@/workouts/catalog';
import { suggestions } from '@/workouts/exercises';
import { bestLoads, EMPTY_EXERCISE, EMPTY_SET, onlyDecimal, onlyDigits, type ExerciseForm, type SetForm } from '@/workouts/form';
import { AddButton, IconButton, Input, NameInput } from './fields';
import { useMoveClock } from './move-figure';

type Props = { value: ExerciseForm[]; onChange: (v: ExerciseForm[]) => void; history: Activity[]; color: string };

const replace = <T,>(list: T[], index: number, item: T) => list.map((x, i) => (i === index ? item : x));
const without = <T,>(list: T[], index: number) => list.filter((_, i) => i !== index);

/** Exercícios da academia: nome e séries com repetições e carga. */
export function ExercisesEditor({ value, onChange, history, color }: Props) {
  const styles = useStyles();
  const card = useCard();
  const reduce = useReduceMotion();
  const clock = useMoveClock();
  const best = bestLoads(history);

  return (
    <View style={styles.list}>
      {value.map((exercise, e) => {
        const change = (patch: Partial<ExerciseForm>) => onChange(replace(value, e, { ...exercise, ...patch }));
        const changeSet = (s: number, patch: Partial<SetForm>) => change({ sets: replace(exercise.sets, s, { ...exercise.sets[s], ...patch }) });
        const record = best.get(sameName(exercise.name));
        const n = e + 1;
        return (
          <Animated.View key={e} entering={reduce || e === 0 ? undefined : FadeInDown.duration(220)} style={card.box}>
            <NameInput
              value={exercise.name}
              onChange={(name) => change({ name })}
              suggest={(typed) => suggestions('gym', typed, history)}
              color={color}
              clock={clock}
              placeholder="Nome ou músculo. Ex.: costas"
              accessibilityLabel={`Exercício ${n}`}>
              {value.length > 1 && <IconButton icon="trash-can-outline" label={`Tirar exercício ${n}`} onPress={() => onChange(without(value, e))} />}
            </NameInput>
            {record !== undefined && record > 0 && (
              <Text style={styles.hint}>Sua maior carga até hoje: {record.toLocaleString('pt-BR')} kg</Text>
            )}
            <View style={styles.row} aria-hidden>
              <Text style={[styles.head, styles.index]}>Série</Text>
              <Text style={[styles.head, styles.flex]}>Repetições</Text>
              <Text style={[styles.head, styles.flex]}>Carga (kg)</Text>
              <View style={styles.gap} />
            </View>
            {exercise.sets.map((set, s) => (
              <View key={s} style={styles.row}>
                <Text style={[styles.index, styles.number]}>{s + 1}</Text>
                <Input
                  style={styles.cell}
                  value={set.reps}
                  onChangeText={(t) => changeSet(s, { reps: onlyDigits(t) })}
                  inputMode="numeric"
                  maxLength={3}
                  placeholder="0"
                  accessibilityLabel={`Repetições da série ${s + 1} do exercício ${n}`}
                />
                <Input
                  style={styles.cell}
                  value={set.kg}
                  onChangeText={(t) => changeSet(s, { kg: onlyDecimal(t) })}
                  inputMode="decimal"
                  maxLength={6}
                  placeholder="0"
                  accessibilityLabel={`Carga da série ${s + 1} do exercício ${n}`}
                />
                {exercise.sets.length > 1 ? (
                  <IconButton icon="close" label={`Tirar série ${s + 1} do exercício ${n}`} onPress={() => change({ sets: without(exercise.sets, s) })} />
                ) : (
                  <View style={styles.gap} />
                )}
              </View>
            ))}
            {/* A série nova já vem igual à última: quase sempre só muda um número. */}
            <AddButton label="Mais uma série" color={color} onPress={() => change({ sets: [...exercise.sets, exercise.sets[exercise.sets.length - 1] ?? EMPTY_SET] })} />
          </Animated.View>
        );
      })}
      <View style={styles.more}>
        <AddButton label="Mais um exercício" color={color} onPress={() => onChange([...value, EMPTY_EXERCISE])} />
      </View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  list: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  flex: { flex: 1 },
  hint: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary, marginTop: -4 },
  head: { fontFamily: fonts.body, fontSize: 12, color: colors.textSecondary },
  index: { width: 36 },
  number: { fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 48, color: colors.text, textAlign: 'center' },
  // `minWidth: 0` deixa o campo encolher em telas estreitas no navegador.
  cell: { flex: 1, minWidth: 0, textAlign: 'center', fontFamily: fonts.titleMedium },
  gap: { width: 44 },
  more: { borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.cardBorder },
}));
