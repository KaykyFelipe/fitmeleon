import { Text } from 'react-native';

import { DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { notify } from '@/components/toast';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { anotherOption, blankOption, buildDiet, isBlank, newKey, placed, rebalanced, theMeal, type Diet, type Meal } from '@/nutrition/diet';
import { saveDiet, saveRoutine, type Eater } from '@/nutrition/diet-store';
import { MAX_ROUTINE, moved, sameMeal, type Planned } from '@/nutrition/routine';
import { fonts, themed } from '@/theme';
import { MealForm } from './meal-form';

type Props = { uid: string | undefined; diet: Diet; eater: Eater | null; /** Já vem com opções prontas: só com plano. */ filled: boolean; /** Sem ela, é uma refeição nova. */ meal?: Meal; color: string; onClose: () => void };

/** Refeição nova na dieta, ou o nome e o horário de uma que já existe. */
export function MealSheet({ uid, diet, eater, filled, meal, color, onClose }: Props) {
  const styles = useStyles();
  /** A dieta com a refeição nova, sem mexer nas outras. */
  const added = ({ kind, name, time }: Planned): Diet => {
    // Sem saber as alergias e o estilo da pessoa, nada vem pronto.
    if (!filled || !eater) return { ...diet, meals: placed(diet.meals, { id: newKey(), kind, name, time, options: [blankOption()] }) };
    // As opções prontas vêm do tamanho que esta refeição teria em um dia como o da pessoa.
    const like = buildDiet([...new Set([...diet.meals.map((m) => m.kind), kind])], eater.goals, eater.avoid, diet.changes.filter((c) => c !== 'menos')).meals.find((m) => m.kind === kind)!;
    const more = like.options.length < 2 ? anotherOption(like, eater.avoid, diet.changes) : null;
    return { ...diet, meals: placed(diet.meals, { ...like, id: newKey(), name, time, options: more ? [...like.options, more] : like.options }) };
  };
  const save = (to: Planned) => {
    if (!meal) return saveDiet(uid, added(to));
    saveDiet(uid, { ...diet, meals: meal.time === to.time ? diet.meals.map((m) => (m.id === meal.id ? { ...m, name: to.name } : m)) : placed(diet.meals, { ...meal, name: to.name, time: to.time }) });
  };

  // Uma refeição a mais, do tamanho dela, passa da meta: a pessoa escolhe se as outras abrem espaço.
  const goals = eater?.goals;
  const question = (to: Planned) => {
    if (meal || !filled || !eater || !goals || diet.meals.every(isBlank)) return null;
    const listed = eater.routine.some((m) => sameMeal(m, to) && m.name === to.name);
    const joins = !listed && eater.routine.length < MAX_ROUTINE;
    const what = theMeal(to);
    const redo = () => {
      haptic.success();
      saveDiet(uid, rebalanced(added(to), goals));
      if (joins) saveRoutine(uid, moved(eater.routine, { from: null, to }));
      notify('Dieta reorganizada', {
        color,
        action: {
          label: 'Desfazer',
          onPress: () => {
            saveDiet(uid, diet);
            if (joins) saveRoutine(uid, eater.routine);
          },
        },
      });
      onClose();
    };
    return {
      title: `Reorganizar com ${what}?`,
      view: (
        <>
          <Text style={styles.text}>{`As porções das outras refeições mudam, e o dia continua em ${formatNumber(Math.round(goals.kcal))} kcal.${joins ? ' A sua rotina é atualizada.' : ''}`}</Text>
          <Cta label="Reorganizar a dieta" color={color} onPress={redo} />
          <DialogOption
            label="Só adicionar"
            onPress={() => {
              save(to);
              onClose();
            }}
          />
        </>
      ),
    };
  };
  return <MealForm have={diet.meals} meal={meal} color={color} onSave={save} question={question} onClose={onClose} />;
}

const useStyles = themed(({ colors }) => ({
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
}));
