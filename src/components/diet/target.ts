import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { notify } from '@/components/toast';
import { useAuth } from '@/lib/auth';
import { inMeal, MAX_ITEMS, newKey, nextMeal, type Diet, type Meal } from '@/nutrition/diet';
import { eat, saveDiet, uneat, useDiary, useSavedDiet } from '@/nutrition/diet-store';
import { nameOf, type Item } from '@/nutrition/foods';
import { useTheme } from '@/theme';
import { dayId } from '@/workouts/form';

/** Para onde vai o alimento escolhido: uma opção de uma refeição ou, sem ela, o diário do dia. Com `troca`, entra no lugar do alimento daquela posição. */
export type Target = { refeicao?: string; opcao?: string; dia?: string; troca?: string };

export function withOption(diet: Diet, mealId: string, optionId: string, change: (items: Item[]) => Item[]): Diet {
  return {
    ...diet,
    meals: diet.meals.map((m) => (m.id !== mealId ? m : { ...m, options: m.options.map((o) => (o.id !== optionId ? o : { ...o, items: change(o.items).slice(0, MAX_ITEMS) })) })),
  };
}

export const withoutOption = (diet: Diet, mealId: string, optionId: string): Diet => ({
  ...diet, meals: diet.meals.map((m) => (m.id !== mealId ? m : { ...m, options: m.options.filter((o) => o.id !== optionId) })),
});

export function useTarget() {
  const params = useLocalSearchParams<Target>();
  const { modalities } = useTheme();
  const { user } = useAuth();
  const uid = user?.uid;
  const saved = useSavedDiet(uid);
  const diet = saved.status === 'ready' ? saved.value : null;
  const [now] = useState(() => new Date());
  const day = params.dia ?? dayId(now);
  const clock = day === dayId(now) ? now : null;
  const diary = useDiary(uid, day);
  const { color } = modalities.meal;
  const meal = diet?.meals.find((m) => m.id === params.refeicao);
  const option = meal?.options.find((o) => o.id === params.opcao);
  const next: Meal | undefined = diet && diary.status === 'ready' ? nextMeal(diet.meals, diary.value, clock) : undefined;

  const place = params.troca === undefined ? -1 : Number(params.troca);
  const there = option?.items[place];
  /** O alimento que vai sair. Guardado: depois da troca, a tela ainda aparece enquanto fecha. */
  const [old, setOld] = useState<Item | null>(null);
  if (!old && there) setOld(there);

  /** Põe na opção da refeição. */
  const put = (to: Meal, optionId: string, items: Item[]) => {
    if (!diet) return;
    if (there && to.id === meal?.id && optionId === option?.id) {
      saveDiet(uid, withOption(diet, to.id, optionId, (now) => now.flatMap((x, i) => (i === place ? items : [x]))));
      return notify(`${nameOf(there)} trocado por ${items.length === 1 ? nameOf(items[0]!).toLowerCase() : 'prato'}`, { color, action: { label: 'Desfazer', onPress: () => saveDiet(uid, diet) } });
    }
    const full = (to.options.find((o) => o.id === optionId)?.items.length ?? 0) + items.length > MAX_ITEMS;
    if (full) return notify('Esta opção já está cheia', { bad: true });
    saveDiet(uid, withOption(diet, to.id, optionId, (now) => [...now, ...items]));
    notify(`${items.length === 1 ? nameOf(items[0]!) : 'Prato'} ${inMeal(to)}`, { color });
  };
  /** Anota no dia como comido. Com `as`, no lugar daquela refeição. */
  const record = (items: Item[], name: string, as?: Meal) => {
    const id = as?.id ?? newKey();
    eat(uid, day, id, { name: as?.name ?? name, items });
    notify(as ? `${as.name}: anotado` : `${name}: anotado`, { color, action: { label: 'Desfazer', onPress: () => uneat(uid, day, id) } });
  };
  return {
    uid, color, day, params, option,
    /** A próxima refeição do dia, para quem veio sem escolher uma. */
    next: next?.options[0] ? next : undefined,
    /** Tem lugar certo: tocar no + já põe nele. */
    fixed: meal && option ? meal : undefined,
    /** Trocando: o alimento que vai sair. */
    old,
    put, record,
    add: (item: Item) => (meal && option ? put(meal, option.id, [item]) : record([item], nameOf(item))),
    // Trocou: volta direto para a opção, mesmo vindo da câmera.
    close: () => (old && params.opcao ? router.dismissTo({ pathname: '/opcao/[id]', params: { id: params.opcao, refeicao: params.refeicao, dia: params.dia } }) : router.canGoBack() ? router.back() : router.replace('/dieta')),
  };
}
