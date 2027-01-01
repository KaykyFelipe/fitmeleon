/**
 * Quanto a pessoa precisa por dia: água, calorias, proteína, carboidratos, gorduras e fibras (docs/especificacao.md, seção 2.1).
 *
 * É a ÚNICA conta desses números no Fitmeleon. As telas chamam esta função, e a IA, quando existir, recebe o resultado pronto e não
 * calcula por conta própria: por isso a tela e a IA nunca dizem números diferentes. Mudou uma regra? Muda aqui, e vale para todos.
 *
 * Lógica pura, com testes em needs.test.ts. As fontes de cada número estão na especificação.
 */
import { ADULT_AGE, ageOn, maxLossKg, visibleSteps, type Answers, type Goal, type Modality, type Sex } from '../onboarding/flow.ts';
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
  /** A conta aberta: as quatro partes somam `kcal`. `goal` é negativo para quem quer perder. */
  parts: { resting: number; routine: number; training: number; goal: number };
  /** Semanas até a meta comendo `kcal`. `null` sem meta, ou quando o piso não deixa espaço para perder. */
  weeks: number | null;
  /** O ritmo pedido passaria do piso de calorias: vale o piso, e a meta demora mais. */
  slowed: boolean;
};

/** Mifflin-St Jeor: gasto do corpo em repouso. Para quem não informou o sexo, vale o meio das duas contas. */
const RESTING = { masculino: 5, feminino: -161, outro: -78, nao_dizer: -78 } as const;
/**
 * Mifflin foi medida só em adultos. Com menos de 18 anos vale Schofield, de 10 a 18 anos, que é a da FAO/OMS (tabela 5.2, kcal por quilo mais um fixo):
 * https://www.fao.org/4/Y5686E/y5686e07.htm
 */
const TEEN_RESTING = { masculino: [17.686, 658.2], feminino: [13.384, 692.6], outro: [15.535, 675.4], nao_dizer: [15.535, 675.4] } as const;
/** Múltiplo do repouso para o dia fora do treino, nas faixas da FAO/OMS. O treino entra à parte, com o gasto dele. */
const ROUTINE: Record<string, number> = { sentado: 1.4, misto: 1.55, em_pe: 1.7 };
const KCAL_PER_KG = 7700;
/** Menor quantidade que o app sugere. Abaixo disso, só com acompanhamento. */
const FLOOR = { masculino: 1500, feminino: 1200, outro: 1500, nao_dizer: 1500 } as const;
/** Proteína por quilo: mais alta para quem está mudando o corpo, e sobe com as horas de treino da semana, sem sair de 1,4 a 2 g. */
const PROTEIN: Record<Goal, number> = { perder: 1.6, ganhar: 1.6, recomposicao: 1.6, manter: 1.4, nao_sei: 1.4 };
const PROTEIN_TRAINING = { max: 0.4, hours: 8 };
const FAT_PER_KG = 0.9;
const FAT_SHARE = { min: 0.2, max: 0.35 };
const PROTEIN_SHARE = 0.35;
/** O mínimo de carboidrato por dia, menos para quem escolheu low-carb. */
const MIN_CARBS_G = 130;
const LOW_CARB_SHARE = 0.25;
const FIBER_PER_1000 = 14;
/**
 * Água para beber. As National Academies dão 3,7 L (homem) e 2,7 L (mulher) por dia, com uns 20% vindo da comida: sobram os 80% daqui.
 * Vale para o corpo de referência delas (`resting`, em kcal: homem de 1,77 m e 70 kg, mulher de 1,63 m e 57 kg, aos 24 anos) e cresce ou encolhe com o
 * repouso de cada pessoa, que já junta peso, altura, idade e sexo. O suor do treino entra à parte. O teto é para corpos muito grandes.
 */
const DRINK = { masculino: { ml: 2960, resting: 1691 }, feminino: { ml: 2160, resting: 1308 }, outro: { ml: 2560, resting: 1500 }, nao_dizer: { ml: 2560, resting: 1500 } } as const;
const SWEAT_ML_PER_HOUR = 500;
const MAX_WATER_ML = 4500;

const between = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Gordura guardada quase não pede proteína. Do peso que passa do IMC 30, conta só um quarto: assim, mais peso nunca dá menos proteína. */
function leanerKg(weightKg: number, heightCm: number): number {
  const square = (heightCm / 100) ** 2;
  if (weightKg <= 30 * square) return weightKg;
  return 30 * square + (weightKg - 30 * square) / 4;
}

export function dailyNeeds(p: Person): Needs {
  const sex = p.sex ?? 'nao_dizer';
  const teen = p.age < ADULT_AGE;
  const [perKg, fixed] = TEEN_RESTING[sex];
  const resting = teen ? perKg * p.weightKg + fixed : 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + RESTING[sex];
  const perWorkout = p.modalities.reduce((sum, m) => sum + usualKcal(m, p.minutes, p.weightKg), 0) / Math.max(1, p.modalities.length);
  const training = (perWorkout * p.trainingDays) / 7;
  const spent = resting * (ROUTINE[p.activity ?? ''] ?? ROUTINE.misto) + training;

  const change = p.targetKg === null || p.paceKg === null ? 0 : p.targetKg - p.weightKg;
  const wantedPace = change < 0 ? Math.min(p.paceKg ?? 0, maxLossKg(p.age)) : (p.paceKg ?? 0);
  const wanted = spent + (Math.sign(change) * wantedPace * KCAL_PER_KG) / 7;
  // Quem ainda cresce nunca come menos do que gasta em repouso.
  const floor = Math.min(teen ? Math.max(FLOOR[sex], resting) : FLOOR[sex], spent);
  const slowed = change < 0 && wanted < floor;
  const kcal = Math.round(Math.max(wanted, change < 0 ? floor : 0));

  const base = leanerKg(p.weightKg, p.heightCm);
  const hours = (p.trainingDays * p.minutes) / 60;
  const proteinPerKg = PROTEIN[p.goal ?? 'nao_sei'] + PROTEIN_TRAINING.max * Math.min(1, hours / PROTEIN_TRAINING.hours);
  const proteinG = Math.round(Math.min(proteinPerKg * base, (PROTEIN_SHARE * kcal) / 4));
  const left = kcal - proteinG * 4;
  let fat = between(FAT_PER_KG * base, (FAT_SHARE.min * kcal) / 9, (FAT_SHARE.max * kcal) / 9);
  if (p.dietStyle === 'low_carb') fat = (left - LOW_CARB_SHARE * kcal) / 9;
  else if (left - fat * 9 < MIN_CARBS_G * 4) fat = Math.max((FAT_SHARE.min * kcal) / 9, (left - MIN_CARBS_G * 4) / 9);
  const fatG = Math.round(fat);

  // Com o ritmo segurado pelo piso, o prazo muda junto: o app não promete a data de um ritmo que não sugeriu.
  const pace = slowed ? ((spent - kcal) * 7) / KCAL_PER_KG : wantedPace;
  const weeks = change === 0 || pace < 0.05 ? null : Math.ceil(Number((Math.abs(change) / pace).toFixed(6)));

  const spentKcal = Math.round(spent);
  const parts = { resting: Math.round(resting), training: Math.round(training), goal: kcal - spentKcal };

  return {
    kcal,
    proteinG,
    fatG,
    carbsG: Math.round((left - fatG * 9) / 4),
    fiberG: Math.round((FIBER_PER_1000 * kcal) / 1000),
    waterMl: Math.round(Math.min(MAX_WATER_ML, (DRINK[sex].ml * resting) / DRINK[sex].resting + (SWEAT_ML_PER_HOUR * hours) / 7) / 100) * 100,
    sleepH: teen ? [8, 10] : p.age >= 65 ? [7, 8] : [7, 9],
    spentKcal,
    parts: { ...parts, routine: spentKcal - parts.resting - parts.training },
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
