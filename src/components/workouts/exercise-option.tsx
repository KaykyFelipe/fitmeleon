import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { fonts, themed, useTheme } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { MUSCLES } from '@/workouts/muscles';
import { MoveFigure } from './move-figure';

type Props = { name: string; color: string; onPress: () => void; onPressIn?: () => void };

/** Exercício para escolher, com o manequim dele. */
export function ExerciseOption({ name, color, onPress, onPressIn }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const exercise = findExercise(name);
  return (
    <Pressable
      style={({ pressed }) => [styles.option, pressed && { borderColor: color }]}
      onPressIn={onPressIn}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={exercise ? `Usar ${name}. ${MUSCLES[exercise.primary]}, ${exercise.equipment}` : `Usar ${name}`}>
      <View style={styles.figure}>
        {exercise ? (
          <MoveFigure id={exercise.id} color={color} size={92} />
        ) : (
          <MaterialCommunityIcons name="dumbbell" size={26} color={colors.textSecondary} />
        )}
      </View>
      <Text style={styles.name} numberOfLines={2}>
        {name}
      </Text>
    </Pressable>
  );
}

export const optionGrid = { flexDirection: 'row', flexWrap: 'wrap', gap: 6 } as const;

const useStyles = themed(({ colors }) => ({
  // Duas por linha: em três, nomes como Desenvolvimento quebram no meio. O máximo mantém todas do mesmo tamanho.
  option: {
    flexGrow: 1, flexBasis: '45%', maxWidth: '49%', gap: 2, padding: 6, borderRadius: 14, borderWidth: 1, borderColor: colors.cardBorder,
    backgroundColor: colors.well,
  },
  figure: { height: 92, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.text, textAlign: 'center' },
}));
