import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Chip, ChipRow, Cta } from '@/components/onboarding/controls';
import { Sheet } from '@/components/sheet';
import { Wheel } from '@/components/wheel';
import { anotherOption, blankOption, buildDiet, MEAL_KINDS, newKey, placed, type Diet, type Meal, type MealKind } from '@/nutrition/diet';
import { saveDiet, type Eater } from '@/nutrition/diet-store';
import { fonts, themed, useTheme } from '@/theme';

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
  const kinds = Object.keys(MEAL_KINDS) as MealKind[];
  const [kind, setKind] = useState<MealKind>(meal?.kind ?? kinds.find((k) => !diet.meals.some((m) => m.kind === k)) ?? 'lanche');
  const [name, setName] = useState(meal?.name ?? '');
  const [at, setAt] = useState(near(meal?.time ?? MEAL_KINDS[kind].time));

  const save = () => {
    const said = name.trim() || MEAL_KINDS[kind].name;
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
    <Sheet visible title={meal ? 'Editar refeição' : 'Nova refeição'} color={color} onClose={onClose}>
      {!meal && (
        <ChipRow>
          {kinds.map((k) => (
            <Chip
              key={k} single label={MEAL_KINDS[k].name} selected={kind === k} color={color}
              onPress={() => {
                setKind(k);
                setAt(near(MEAL_KINDS[k].time));
              }}
            />
          ))}
        </ChipRow>
      )}
      <View>
        <TextInput
          style={styles.input} value={name} onChangeText={setName} placeholder={meal ? 'Nome' : `Nome (${MEAL_KINDS[kind].name})`} placeholderTextColor={colors.placeholder} maxLength={24} returnKeyType="done" accessibilityLabel="Nome da refeição"
        />
      </View>
      <View style={place.wheel}>
        <Wheel key={kind} labels={TIMES} start={at} onChange={setAt} color={color} accessibilityLabel="Horário" />
      </View>
      <Cta label={meal ? 'Salvar' : 'Adicionar'} color={color} onPress={save} />
    </Sheet>
  );
}

const place = StyleSheet.create({ wheel: { marginVertical: -6 } });
const useStyles = themed(({ colors }) => ({
  input: { height: 50, paddingHorizontal: 16, borderRadius: 25, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.text },
}));
