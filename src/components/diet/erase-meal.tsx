import { useState } from 'react';
import { Text } from 'react-native';

import { DialogOption } from '@/components/dialog';
import { Cta } from '@/components/onboarding/controls';
import { Sheet } from '@/components/sheet';
import { notify } from '@/components/toast';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { afterWindow } from '@/lib/leave';
import { isBlank, rebalanced, theMeal, without, type Diet, type Goals, type Meal } from '@/nutrition/diet';
import { saveDiet } from '@/nutrition/diet-store';
import { fonts, themed } from '@/theme';

type Props = { uid: string | undefined; diet: Diet | null; /** Só com plano: sem elas, a refeição sai sem pergunta. */ goals: Goals; color: string; onGone?: () => void };

/** Excluir uma refeição, da dieta e da rotina. Com a dieta montada, pergunta se as outras ocupam o lugar dela. `sheet` vai no fim da tela. */
export function useEraseMeal({ uid, diet, goals, color, onGone }: Props) {
  const styles = useStyles();
  const [meal, setMeal] = useState<Meal | null>(null);
  const remove = (gone: Meal, redo: boolean) => {
    if (!diet) return;
    haptic.success();
    setMeal(null);
    const rest = without(diet, gone);
    saveDiet(uid, redo && goals ? rebalanced(rest, goals) : rest);
    notify(redo ? 'Dieta atualizada' : `${gone.name} saiu da dieta e da rotina`, { color, action: { label: 'Desfazer', onPress: () => saveDiet(uid, diet) } });
    if (onGone) afterWindow(onGone);
  };
  /** Refeição vazia não muda as calorias do dia, e sem outra com comida não há o que refazer. */
  const asks = (gone: Meal) => Boolean(diet && goals) && !isBlank(gone) && !without(diet!, gone).meals.every(isBlank);
  const erase = (gone: Meal) => {
    if (!diet) return;
    if (!asks(gone)) return remove(gone, false);
    // O menu ou a folha de onde veio o toque ainda está fechando.
    afterWindow(() => setMeal(gone));
  };
  const sheet = meal && goals && (
    <Sheet visible title={`Atualizar a dieta sem ${theMeal(meal)}?`} color={color} onClose={() => setMeal(null)}>
      <Text style={styles.text}>{`As porções das outras refeições mudam para o dia voltar à meta de ${formatNumber(Math.round(goals.kcal))} kcal.`}</Text>
      <Cta label="Atualizar a dieta" color={color} onPress={() => remove(meal, true)} />
      <DialogOption label="Só excluir" onPress={() => remove(meal, false)} />
    </Sheet>
  );
  return { erase, asks, sheet };
}

const useStyles = themed(({ colors }) => ({
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary },
}));
