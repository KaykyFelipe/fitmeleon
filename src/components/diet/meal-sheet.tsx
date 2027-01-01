import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Cta } from '@/components/onboarding/controls';
import { Sheet } from '@/components/sheet';
import { haptic } from '@/lib/haptics';
import { Wheel } from '@/components/wheel';
import { anotherOption, blankOption, buildDiet, missingKinds, namedMeal, newKey, placed, timeFor, type Diet, type Meal, type MealKind } from '@/nutrition/diet';
import { saveDiet, type Eater } from '@/nutrition/diet-store';
import { fonts, themed, useTheme } from '@/theme';
import { MealTiles } from './meal-tiles';

const STEP = 15;
const TIMES = Array.from({ length: (24 * 60) / STEP }, (_, i) => `${String(Math.floor((i * STEP) / 60)).padStart(2, '0')}:${String((i * STEP) % 60).padStart(2, '0')}`);
const near = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return Math.min(TIMES.length - 1, Math.round((h! * 60 + m!) / STEP));
};

type Props = { uid: string | undefined; diet: Diet; eater: Eater | null; /** Já vem com opções prontas: só com plano. */ filled: boolean; /** Sem ela, é uma refeição nova. */ meal?: Meal; color: string; onClose: () => void };

/** Refeição nova, ou o nome e o horário de uma que já existe. */
export function MealSheet({ uid, diet, eater, filled, meal, color, onClose }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const options = missingKinds(diet.meals);
  const [pick, setPick] = useState<MealKind | 'outra'>(options[0]!);
  const [name, setName] = useState(meal?.name ?? '');
  const [at, setAt] = useState(near(meal?.time ?? timeFor(pick, diet.meals)));

  const writes = meal !== undefined || pick === 'outra';
  const save = () => {
    const { kind, name: said } = meal ? { kind: meal.kind, name: name.trim() } : namedMeal(pick, name, TIMES[at]!, diet.meals);
    if (meal) saveDiet(uid, { ...diet, meals: meal.time === TIMES[at] ? diet.meals.map((m) => (m.id === meal.id ? { ...m, name: said } : m)) : placed(diet.meals, { ...meal, name: said, time: TIMES[at]! }) });
    // Sem saber as alergias e o estilo da pessoa, nada vem pronto.
    else if (!filled || !eater) saveDiet(uid, { ...diet, meals: placed(diet.meals, { id: newKey(), kind, name: said, time: TIMES[at]!, options: [blankOption()] }) });
    else {
      // As opções prontas vêm do tamanho que esta refeição teria em um dia como o da pessoa.
      const like = buildDiet([...new Set([...diet.meals.map((m) => m.kind), kind])], eater.goals, eater.avoid, diet.changes.filter((c) => c !== 'menos')).meals.find((m) => m.kind === kind)!;
      const more = like.options.length < 2 ? anotherOption(like, eater.avoid, diet.changes) : null;
      saveDiet(uid, { ...diet, meals: placed(diet.meals, { ...like, id: newKey(), name: said, time: TIMES[at]!, options: more ? [...like.options, more] : like.options }) });
    }
    onClose();
  };

  return (
    <Sheet visible title={meal ? 'Nome e horário' : 'Nova refeição'} color={color} onClose={onClose}>
      {!meal && (
        <MealTiles
          options={options} on={[pick]} color={color}
          onPress={(to) => {
            haptic.select();
            setPick(to);
            setAt(near(timeFor(to, diet.meals)));
          }}
        />
      )}
      {writes && (
        <View>
          <TextInput style={styles.input} value={name} onChangeText={setName} autoFocus={!meal} placeholder="Nome da refeição" placeholderTextColor={colors.placeholder} maxLength={24} returnKeyType="done" accessibilityLabel="Nome da refeição" />
        </View>
      )}
      <Text style={styles.label}>Que horas?</Text>
      <View style={place.wheel}>
        <Wheel key={pick} labels={TIMES} start={at} onChange={setAt} color={color} accessibilityLabel="Horário" />
      </View>
      <Cta label={meal ? 'Salvar' : 'Adicionar'} color={color} disabled={writes && !name.trim()} onPress={save} />
    </Sheet>
  );
}

const place = StyleSheet.create({ wheel: { marginTop: -12, marginBottom: -6 } });
const useStyles = themed(({ colors }) => ({
  label: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.textSecondary },
  input: { height: 50, paddingHorizontal: 16, borderRadius: 25, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.text, outlineStyle: 'solid', outlineWidth: 0 },
}));
