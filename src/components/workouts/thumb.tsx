import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { useCard } from '@/components/profile/card';
import { fonts, themed, useTheme } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { count, relativeDay } from '@/workouts/describe';
import type { lastWorkout } from '@/workouts/live';
import { MoveFigure } from './move-figure';

const SIZE = 70;

/** Manequim pequeno do exercício, parado, para listas. */
export function Thumb({ name, color }: { name: string; color: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const exercise = findExercise(name);
  return (
    <View style={styles.thumb}>
      {exercise ? (
        <MoveFigure id={exercise.id} color={color} size={SIZE} />
      ) : (
        <MaterialCommunityIcons name="dumbbell" size={24} color={colors.textSecondary} />
      )}
    </View>
  );
}

type LastProps = { color: string; title: string; last: NonNullable<ReturnType<typeof lastWorkout>>; onPress: () => void };

/** Atalho para partir dos exercícios do último treino de musculação. */
export function LastWorkoutCard({ title, last, color, onPress }: LastProps) {
  const card = useCard();
  const styles = useStyles();
  return (
    <Pressable style={({ pressed }) => [card.box, styles.last, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button">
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
          <Thumb key={n} name={n} color={color} />
        ))}
      </View>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1, gap: 2 },
  last: { borderWidth: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.7 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  thumbs: { flexDirection: 'row', gap: 8 },
  thumb: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
}));
