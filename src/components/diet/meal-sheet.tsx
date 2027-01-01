import { anotherOption, blankOption, buildDiet, newKey, placed, type Diet, type Meal } from '@/nutrition/diet';
import { saveDiet, type Eater } from '@/nutrition/diet-store';
import type { Planned } from '@/nutrition/routine';
import { MealForm } from './meal-form';

type Props = { uid: string | undefined; diet: Diet; eater: Eater | null; /** Já vem com opções prontas: só com plano. */ filled: boolean; /** Sem ela, é uma refeição nova. */ meal?: Meal; color: string; onClose: () => void };

/** Refeição nova na dieta, ou o nome e o horário de uma que já existe. */
export function MealSheet({ uid, diet, eater, filled, meal, color, onClose }: Props) {
  const save = ({ kind, name, time }: Planned) => {
    if (meal) return saveDiet(uid, { ...diet, meals: meal.time === time ? diet.meals.map((m) => (m.id === meal.id ? { ...m, name } : m)) : placed(diet.meals, { ...meal, name, time }) });
    // Sem saber as alergias e o estilo da pessoa, nada vem pronto.
    if (!filled || !eater) return saveDiet(uid, { ...diet, meals: placed(diet.meals, { id: newKey(), kind, name, time, options: [blankOption()] }) });
    // As opções prontas vêm do tamanho que esta refeição teria em um dia como o da pessoa.
    const like = buildDiet([...new Set([...diet.meals.map((m) => m.kind), kind])], eater.goals, eater.avoid, diet.changes.filter((c) => c !== 'menos')).meals.find((m) => m.kind === kind)!;
    const more = like.options.length < 2 ? anotherOption(like, eater.avoid, diet.changes) : null;
    saveDiet(uid, { ...diet, meals: placed(diet.meals, { ...like, id: newKey(), name, time, options: more ? [...like.options, more] : like.options }) });
  };
  return <MealForm have={diet.meals} meal={meal} color={color} onSave={save} onClose={onClose} />;
}
