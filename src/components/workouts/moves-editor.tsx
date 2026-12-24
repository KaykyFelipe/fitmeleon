import { Text, View } from 'react-native';

import { useCard } from '@/components/profile/card';
import type { Activity } from '@/profile/types';
import { fonts, themed } from '@/theme';
import { suggestions } from '@/workouts/exercises';
import { EMPTY_MOVE, onlyDigits, type MoveForm } from '@/workouts/form';
import { AddButton, IconButton, Input, NameInput } from './fields';
import { useMoveClock } from './move-figure';

type Props = { title: string; value: MoveForm[]; onChange: (v: MoveForm[]) => void; history: Activity[]; color: string };

/** Movimentos do WOD ou do treino em casa, com o total de repetições. */
export function MovesEditor({ title, value, onChange, history, color }: Props) {
  const card = useCard();
  const styles = useStyles();
  const clock = useMoveClock();
  const change = (i: number, patch: Partial<MoveForm>) => onChange(value.map((m, j) => (j === i ? { ...m, ...patch } : m)));

  return (
    <View style={card.box}>
      <View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.hint}>As repetições são a soma do treino inteiro. Pode deixar em branco.</Text>
      </View>
      {value.map((move, i) => (
        <NameInput
          key={i}
          value={move.name}
          onChange={(name) => change(i, { name })}
          suggest={(typed) => suggestions('moves', typed, history)}
          color={color}
          clock={clock}
          placeholder="Movimento"
          accessibilityLabel={`Movimento ${i + 1}`}>
          <Input
            style={styles.reps}
            value={move.reps}
            onChangeText={(t) => change(i, { reps: onlyDigits(t) })}
            inputMode="numeric"
            maxLength={4}
            placeholder="reps"
            accessibilityLabel={`Repetições do movimento ${i + 1}`}
          />
          {value.length > 1 && <IconButton icon="close" label={`Tirar movimento ${i + 1}`} onPress={() => onChange(value.filter((_, j) => j !== i))} />}
        </NameInput>
      ))}
      <AddButton label="Mais um movimento" color={color} onPress={() => onChange([...value, EMPTY_MOVE])} />
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  title: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  reps: { width: 76, textAlign: 'center', fontFamily: fonts.titleMedium },
}));
