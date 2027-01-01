import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Pile, type Card } from '@/components/pile';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { haptic } from '@/lib/haptics';
import { arranged, isBlank, MAX_MEALS, newKey, nextMeal, pileOf, type Day, type Diet, type Meal } from '@/nutrition/diet';
import { saveDiet } from '@/nutrition/diet-store';
import { fonts } from '@/theme';
import { count } from '@/workouts/describe';
import { INK, MealFolder } from './folder';
import { MealMenu } from './meal-menu';

/** Mais alta que a dos treinos: o botão fica embaixo do nome, e a comida, livre ao lado. */
export const TALL = 168;
/** O que a pasta diz embaixo do nome. */
export const metaOf = (meal: Meal) => (isBlank(meal) ? 'Vazia' : count(meal.options.filter((o) => o.items.length > 0).length, 'opção', 'opções'));
/** As pastas só entram subindo na primeira vez que a aba abre. */
let entered = false;

type Props = {
  /** Acabou de ser montada: as pastas chegam de novo. */
  again?: boolean;
  uid: string | undefined;
  diet: Diet;
  day: Day;
  /** O dia que a tela mostra: trocar de dia não anima nada. */
  scene: string;
  width: number;
  color: string;
  sorting: boolean;
  onSorting: (on: boolean) => void;
  swiped: string | null;
  onSwiped: (id: string | null) => void;
  onOpen: (meal: Meal) => void;
  onCheck: (meal: Meal) => void;
  onEdit: (meal: Meal) => void;
};

/** As refeições do dia em uma pilha de pastas. A que a pessoa marca vai para trás, e a próxima aparece. */
export function MealStack({ again = false, uid, diet, day, scene, width, color, sorting, onSorting, swiped, onSwiped, onOpen, onCheck, onEdit }: Props) {
  const [enters] = useState(() => again || !entered);
  useEffect(() => {
    entered = true;
  }, []);
  const { meals } = diet;
  const pile = pileOf(meals, day);
  const mealOf = (id: string) => meals.find((x) => x.id === id)!;
  const next = nextMeal(meals, day);

  const arrange = (to: Meal[]) => {
    if (to.map((x) => x.id).join() === meals.map((x) => x.id).join()) return;
    haptic.success();
    saveDiet(uid, { ...diet, meals: to });
  };
  const erase = (meal: Meal) => {
    haptic.success();
    onSwiped(null);
    saveDiet(uid, { ...diet, meals: meals.filter((x) => x.id !== meal.id) });
    notify(`${meal.name} saiu da dieta`, { color, action: { label: 'Desfazer', onPress: () => saveDiet(uid, diet) } });
  };
  const copy = (meal: Meal) => {
    const at = meals.indexOf(meal) + 1;
    const twin = { ...meal, id: newKey(), name: `${meal.name} 2`.slice(0, 24), options: meal.options.map((o) => ({ ...o, id: newKey() })) };
    saveDiet(uid, { ...diet, meals: [...meals.slice(0, at), twin, ...meals.slice(at)] });
    notify('Refeição duplicada', { color, action: { label: 'Desfazer', onPress: () => saveDiet(uid, diet) } });
  };

  const cards = pile.map((meal): Card => {
    const eaten = day.eaten[meal.id];
    const done = Boolean(eaten);
    const blank = isBlank(meal);
    const full = meal.options.filter((o) => o.items.length > 0);
    const meta = metaOf(meal);
    const foods = eaten?.items ?? full[0]?.items ?? [];
    const waiting = meals.filter((x) => !day.eaten[x.id]);
    return {
      id: meal.id,
      name: meal.name,
      ink: INK,
      done,
      label: `${meal.name}, ${meal.time}. ${meta}${done ? '. Comido' : ''}`,
      face: (look) => <MealFolder name={meal.name} kind={meal.kind} time={meal.time} meta={meta} foods={foods} done={done} {...look} />,
      button: () => (
        <Tap style={styles.check} hitSlop={6} onPress={() => onCheck(meal)} {...(blank && !done ? { accessibilityLabel: `Montar: ${meal.name}` } : { accessibilityRole: 'checkbox', 'aria-checked': done, accessibilityLabel: `Comi: ${meal.name}` })}>
          <MaterialCommunityIcons name={done ? 'undo-variant' : blank ? 'plus' : 'check-bold'} size={blank && !done ? 21 : 18} color="#ff9d2e" />
          <Text style={styles.checkText} maxFontSizeMultiplier={1.1}>
            {done ? 'Desfazer' : blank ? 'Montar' : 'Comi'}
          </Text>
        </Tap>
      ),
      quick: { label: done ? 'Desfazer' : blank ? 'Montar' : 'Comi', icon: done ? 'undo-variant' : blank ? 'plus' : 'check-bold', onPress: () => onCheck(meal) },
      menu: (opened, leaving, open) => (
        <MealMenu
          {...opened} {...leaving} meal={meal} done={done} blank={blank} onOpen={open} onCheck={() => onCheck(meal)} onEdit={() => onEdit(meal)} onErase={() => erase(meal)}
          onSome={blank ? undefined : open}
          onSort={meals.length > 1 ? () => onSorting(true) : undefined}
          onNext={done || meal === next ? undefined : () => arrange(arranged(meals, day, [...pile.filter((x) => day.eaten[x.id]), ...waiting.filter((x) => x !== meal).reverse(), meal].map((x) => x.id)))}
          onCopy={meals.length < MAX_MEALS ? () => copy(meal) : undefined}
        />
      ),
    };
  });

  return (
    <Pile
      cards={cards} width={width} sorting={sorting} swiped={swiped} onSwiped={onSwiped} enters={enters} rises={false} scene={scene} tall={TALL} buttonLeft
      onOpen={(id) => onOpen(mealOf(id))} onErase={(id) => erase(mealOf(id))} onArrange={(ids) => arrange(arranged(meals, day, ids))}
    />
  );
}

const styles = StyleSheet.create({
  check: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 40, borderRadius: 20, paddingLeft: 14, paddingRight: 18, backgroundColor: INK },
  checkText: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: '#ffffff' },
});
