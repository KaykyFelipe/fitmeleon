/**
 * Quanto a pessoa precisa por dia: água, calorias, proteína, carboidratos, gorduras e fibras (docs/especificacao.md, seção 2.1).
 *
 * É a ÚNICA conta desses números no Fitmeleon. As telas chamam esta função, e a IA, quando existir, recebe o resultado pronto e não
 * calcula por conta própria: por isso a tela e a IA nunca dizem números diferentes. Mudou uma regra? Muda aqui, e vale para todos.
 *
 * Lógica pura, com testes em needs.test.ts. As fontes de cada número estão na especificação.
 */
import { ageOn, visibleSteps, type Answers, type Goal, type Modality, type Sex } from '../onboarding/flow.ts';
import { usualKcal } from '../workouts/calories.ts';

export type Person = {
  sex: Sex | null;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Goal | null;
  /** Só quando há meta de peso e ritmo combinados. */
  targetKg: number | null;
  paceKg: number | null;
  modalities: Modality[];
  trainingDays: number;
  minutes: number;
  /** Como é o resto do dia, fora o treino. */
  activity: string | null;
  dietStyle: string;
};

export type Needs = {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  waterMl: number;
  /** Horas de sono, de quanto a quanto. */
  sleepH: [number, number];
  /** O que o corpo gasta em um dia comum, com os treinos da semana divididos por sete. */
  spentKcal: number;
  /** Semanas até a meta comendo `kcal`. `null` sem meta, ou quando o piso não deixa espaço para perder. */
  weeks: number | null;
  /** O ritmo pedido passaria do piso de calorias: vale o piso, e a meta demora mais. */
  slowed: boolean;
};

/** Mifflin-St Jeor: gasto do corpo em repouso. Para quem não informou o sexo, vale o meio das duas contas. */
const RESTING = { masculino: 5, feminino: -161, outro: -78, nao_dizer: -78 } as const;
/** Múltiplo do repouso para o dia fora do treino, nas faixas da FAO/OMS. O treino entra à parte, com o gasto dele. */
const ROUTINE: Record<string, number> = { sentado: 1.4, misto: 1.55, em_pe: 1.7 };
const KCAL_PER_KG = 7700;
/** Menor quantidade que o app sugere. Abaixo disso, só com acompanhamento. */
const FLOOR = { masculino: 1500, feminino: 1200, outro: 1500, nao_dizer: 1500 } as const;
/** Proteína por quilo: mais alta para quem está mudando o corpo, para proteger e construir músculo. */
const PROTEIN: Record<Goal, number> = { perder: 1.8, ganhar: 1.8, recomposicao: 1.8, manter: 1.6, nao_sei: 1.6 };
const FAT_PER_KG = 0.9;
const FAT_SHARE = { min: 0.2, max: 0.35 };
const PROTEIN_SHARE = 0.35;
/** O mínimo de carboidrato por dia, menos para quem escolheu low-carb. */
const MIN_CARBS_G = 130;
const LOW_CARB_SHARE = 0.25;
const FIBER_PER_1000 = 14;
/** Água por quilo, até cada idade. */
const WATER = [{ until: 55, ml: 35 }, { until: 65, ml: 30 }, { until: Infinity, ml: 25 }];

const between = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const step = (n: number, size: number) => Math.round(n / size) * size;

/** Gordura guardada quase não pede proteína nem água. Com IMC acima de 30, conta o peso no IMC 25 mais um quarto do que passa dele. */
function leanerKg(weightKg: number, heightCm: number): number {
  const square = (heightCm / 100) ** 2;
  if (weightKg <= 30 * square) return weightKg;
  return 25 * square + (weightKg - 25 * square) / 4;
}

export function dailyNeeds(p: Person): Needs {
  const sex = p.sex ?? 'nao_dizer';
  const resting = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + RESTING[sex];
  const perWorkout = p.modalities.reduce((sum, m) => sum + usualKcal(m, p.minutes, p.weightKg), 0) / Math.max(1, p.modalities.length);
  const spent = resting * (ROUTINE[p.activity ?? ''] ?? ROUTINE.misto) + (perWorkout * p.trainingDays) / 7;

  const change = p.targetKg === null || p.paceKg === null ? 0 : p.targetKg - p.weightKg;
  const wanted = spent + (Math.sign(change) * (p.paceKg ?? 0) * KCAL_PER_KG) / 7;
  const floor = Math.min(FLOOR[sex], spent);
  const slowed = change < 0 && wanted < floor;
  const kcal = step(Math.max(wanted, change < 0 ? floor : 0), 10);

  const base = leanerKg(p.weightKg, p.heightCm);
  const proteinG = Math.round(Math.min(PROTEIN[p.goal ?? 'nao_sei'] * base, (PROTEIN_SHARE * kcal) / 4));
  const left = kcal - proteinG * 4;
  let fat = between(FAT_PER_KG * base, (FAT_SHARE.min * kcal) / 9, (FAT_SHARE.max * kcal) / 9);
  if (p.dietStyle === 'low_carb') fat = (left - LOW_CARB_SHARE * kcal) / 9;
  else if (left - fat * 9 < MIN_CARBS_G * 4) fat = Math.max((FAT_SHARE.min * kcal) / 9, (left - MIN_CARBS_G * 4) / 9);
  const fatG = Math.round(fat);

  // Com o ritmo segurado pelo piso, o prazo muda junto: o app não promete a data de um ritmo que não sugeriu.
  const pace = slowed ? ((spent - kcal) * 7) / KCAL_PER_KG : (p.paceKg ?? 0);
  const weeks = change === 0 || pace < 0.05 ? null : Math.ceil(Number((Math.abs(change) / pace).toFixed(6)));

  return {
    kcal,
    proteinG,
    fatG,
    carbsG: Math.round((left - fatG * 9) / 4),
    fiberG: Math.round((FIBER_PER_1000 * kcal) / 1000),
    waterMl: step(WATER.find((w) => p.age <= w.until)!.ml * base, 100),
    sleepH: p.age >= 65 ? [7, 8] : [7, 9],
    spentKcal: step(spent, 10),
    weeks,
    slowed,
  };
}

/** Os números de quem respondeu ao cadastro. `null` para quem preferiu não informar o corpo: sem peso e altura não há conta. */
export function needsFromAnswers(a: Answers, today: Date): Needs | null {
  if (a.bodyConsent !== true) return null;
  // A meta de um objetivo que a pessoa trocou não vale mais.
  const pace = visibleSteps(a).includes('ritmo');
  return dailyNeeds({
    sex: a.sex,
    age: ageOn(a.birth, today),
    heightCm: a.heightCm,
    weightKg: a.weightKg,
    goal: a.goal,
    targetKg: pace ? a.targetKg : null,
    paceKg: pace ? a.paceKg : null,
    modalities: a.modalities,
    trainingDays: a.days.length,
    minutes: a.minutes,
    activity: a.activity,
    dietStyle: a.dietStyle,
  });
}

/** Copos para beber a água do dia. */
export const CUP_ML = 300;
export const cups = (waterMl: number) => Math.round(waterMl / CUP_ML);
