import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { Chip } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import type { Activity } from '@/profile/types';
import { fonts, themed, useTheme } from '@/theme';
import { findExercise, sameName } from '@/workouts/catalog';
import { count, relativeDay } from '@/workouts/describe';
import { suggestions } from '@/workouts/exercises';
import type { lastWorkout } from '@/workouts/live';
import { MUSCLES, type Muscle } from '@/workouts/muscles';
import { ExerciseOption, optionGrid } from './exercise-option';
import { AddButton, Input } from './fields';
import { MoveFigure } from './move-figure';

const FILTERS: Muscle[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs'];

type Look = { color: string; clock: SharedValue<number> };

/** Boneco pequeno do exercício, para listas. */
export function Thumb({ name, color, clock }: Look & { name: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const exercise = findExercise(name);
  return (
    <View style={styles.thumb}>
      {exercise ? (
        <MoveFigure move={exercise.move} load={exercise.load} muscle={exercise.primary} color={color} width={60} height={54} clock={clock} />
      ) : (
        <MaterialCommunityIcons name="dumbbell" size={24} color={colors.textSecondary} />
      )}
    </View>
  );
}

type LastProps = Look & { title: string; last: NonNullable<ReturnType<typeof lastWorkout>>; onPress: () => void };

/** Atalho para partir dos exercícios do último treino de musculação. */
export function LastWorkoutCard({ title, last, color, clock, onPress }: LastProps) {
  const card = useCard();
  const styles = useStyles();
  return (
    <Pressable style={({ pressed }) => [card.box, { borderColor: color }, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button">
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text style={styles.name}>{title}</Text>
          <Text style={card.text}>
            {last.activity.title}, {relativeDay(last.activity.startAt, new Date()).toLowerCase()}. {count(last.names.length, 'exercício', 'exercícios')}.
          </Text>
        </View>
        <MaterialCommunityIcons name="repeat" size={24} color={color} />
      </View>
      <View style={styles.thumbs}>
        {last.names.slice(0, 4).map((n) => (
          <Thumb key={n} name={n} color={color} clock={clock} />
        ))}
      </View>
    </Pressable>
  );
}

type PickerProps = Look & {
  /** `moves` sugere primeiro os movimentos funcionais, para WOD e treino em casa. */
  kind?: 'gym' | 'moves';
  chosen: string[];
  history: Activity[];
  onPick: (name: string) => void;
};

/** Busca de exercício por nome, músculo ou equipamento, com o boneco de cada um. O que já foi escolhido não aparece. */
export function ExercisePicker({ kind = 'gym', chosen, history, color, clock, onPick }: PickerProps) {
  const styles = useStyles();
  const [query, setQuery] = useState('');
  const taken = new Set(chosen.map(sameName));
  const found = suggestions(kind, query, history, { max: 8 + taken.size, exact: true });
  const options = found.filter((n) => !taken.has(sameName(n))).slice(0, 8);
  const typed = query.trim();
  const isMuscle = FILTERS.some((m) => MUSCLES[m] === query);
  const custom = typed.length > 1 && !isMuscle && !taken.has(sameName(typed)) && !found.some((n) => sameName(n) === sameName(typed));
  const pick = (name: string) => {
    onPick(name);
    setQuery('');
  };
  return (
    <>
      <Input value={query} onChangeText={setQuery} maxLength={60} placeholder="Nome, músculo ou equipamento" accessibilityLabel="Procurar exercício" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.bleed} contentContainerStyle={styles.chips}>
        {FILTERS.map((m) => (
          <Chip key={m} single label={MUSCLES[m]} selected={query === MUSCLES[m]} onPress={() => setQuery(query === MUSCLES[m] ? '' : MUSCLES[m])} color={color} />
        ))}
      </ScrollView>
      <View style={optionGrid}>
        {options.map((n) => (
          <ExerciseOption key={n} name={n} color={color} clock={clock} onPress={() => pick(n)} />
        ))}
      </View>
      {custom && <AddButton label={`Usar “${typed}”`} onPress={() => pick(typed)} color={color} />}
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.7 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  thumbs: { flexDirection: 'row', gap: 8 },
  thumb: { width: 64, height: 60, borderRadius: 14, backgroundColor: colors.well, alignItems: 'center', justifyContent: 'center' },
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 16 },
}));
