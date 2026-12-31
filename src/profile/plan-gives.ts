import type { ComponentProps } from 'react';
import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

import { formatNumber } from '@/lib/format';

export type PaidPlan = 'plus' | 'pro';
type Give = { icon: ComponentProps<typeof MaterialCommunityIcons>['name']; title: string; text: string };

/** O que cada plano libera, com os números da pessoa quando ela já disse. A mesma lista no cadastro e nos convites dentro do app. */
export function planGives(plan: PaidPlan, { meals = 0, days = 0, kcal }: { meals?: number; days?: number; kcal?: number }): Give[] {
  const which = meals === 0 ? 'Todas as refeições' : meals === 1 ? 'Sua refeição' : `Suas ${meals} refeições`;
  const diet: Give = { icon: 'silverware-fork-knife', title: 'Dieta montada pelo Leon', text: `${which}${kcal ? `, dentro de ${formatNumber(kcal)} kcal` : ''}` };
  const photos = (n: number): Give => ({ icon: 'camera-outline', title: `${n} fotos do prato por mês`, text: 'Ele olha a foto e soma para você' });
  if (plan === 'plus') return [diet, photos(20)];
  return [diet, { icon: 'dumbbell', title: 'Treino montado pelo Leon', text: days === 0 ? 'Para os seus dias de treino' : days === 1 ? 'Para o seu dia de treino' : `Para os seus ${days} dias de treino` }, photos(40)];
}
