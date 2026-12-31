import type { ComponentProps } from 'react';
import type MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

import { formatNumber } from '../lib/format.ts';

export type PaidPlan = 'plus' | 'pro';
export type Give = {
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  title: string;
  text: string;
  /** O principal do plano: é o que o cadastro mostra. */
  main?: true;
  /** Ainda não existe no app. Quando existir, é só tirar esta marca. */
  soon?: true;
};

const photos = (n: number): Give => ({ icon: 'camera-outline', title: `${n} fotos do prato por mês`, text: 'O Leon olha a foto e soma para você', main: true });
const shields = (n: number): Give => ({ icon: 'shield-half-full', title: `${n} proteções da sequência por mês`, text: 'Perdeu um treino? Ela continua', soon: true });

/** O que cada plano libera, com os números da pessoa quando ela já disse. A mesma lista no cadastro, nos convites, no selo e nas Configurações. */
export function planGives(plan: PaidPlan, { meals = 0, days = 0, kcal }: { meals?: number; days?: number; kcal?: number } = {}): Give[] {
  const which = meals === 0 ? 'Todas as refeições' : meals === 1 ? 'Sua refeição' : `Suas ${meals} refeições`;
  const diet: Give = { icon: 'silverware-fork-knife', title: 'Dieta montada pelo Leon', text: `${which}${kcal ? `, dentro de ${formatNumber(kcal)} kcal` : ''}`, main: true };
  if (plan === 'plus')
    return [
      diet,
      photos(20),
      { icon: 'swap-horizontal', title: 'Dieta nova quando enjoar', text: 'Mais barata, mais rápida ou sem frango' },
      { icon: 'message-text-outline', title: 'Dicas do Leon', text: 'Ele lembra da água e da próxima refeição' },
      { icon: 'check-decagram-outline', title: 'Selo azul', text: 'Do lado do seu nome' },
      { icon: 'cart-outline', title: 'Lista de compras da semana', text: 'O que comprar para a sua dieta, e quanto', soon: true },
      shields(2),
      { icon: 'file-document-outline', title: 'Dieta e fichas em PDF', text: 'Para imprimir ou mandar para alguém', soon: true },
      { icon: 'palette-outline', title: 'Leon e ícone na sua cor', text: 'O camaleão e o app do seu jeito', soon: true },
    ];
  return [
    { icon: 'plus-circle-outline', title: 'Tudo do Plus', text: 'A dieta, as dicas e o que mais chegar nele' },
    photos(40),
    { icon: 'check-decagram-outline', title: 'Selo laranja', text: 'No lugar do azul' },
    { icon: 'dumbbell', title: 'Treino montado pelo Leon', text: days === 0 ? 'Para os seus dias de treino' : days === 1 ? 'Para o seu dia de treino' : `Para os seus ${days} dias de treino`, main: true, soon: true },
    { icon: 'calendar-sync-outline', title: 'Ficha que muda com você', text: 'Ajustada toda semana pelo que você fez', soon: true },
    { icon: 'weight-kilogram', title: 'Carga sugerida na série', text: 'Quanto pôr na barra, pelo seu histórico', soon: true },
    { icon: 'lightning-bolt-outline', title: 'Treino adaptado na hora', text: 'Academia cheia, viagem ou pouco tempo', soon: true },
    { icon: 'food-apple-outline', title: 'Dieta que segue o treino', text: 'Mais energia nos dias mais pesados', soon: true },
    { icon: 'chat-processing-outline', title: 'Conversa com o Leon', text: 'Tire dúvidas de treino e de dieta', soon: true },
    { icon: 'run', title: 'Plano de corrida', text: 'Semana a semana, até a sua prova', soon: true },
    { icon: 'chart-line', title: 'Relatório da semana', text: 'O que evoluiu e o que ajustar', soon: true },
    shields(4),
  ];
}

/** O que o cadastro mostra: a dieta, o treino e as fotos. */
export const planHighlights = (plan: PaidPlan, person: Parameters<typeof planGives>[1]): Give[] => {
  const diet = planGives('plus', person).slice(0, 1);
  const own = planGives(plan, person).filter((g) => g.main);
  return plan === 'plus' ? own : [...diet, ...own.sort((a, b) => Number(!!b.soon) - Number(!!a.soon))];
};
