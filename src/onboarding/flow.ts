/** Regras do onboarding, sem interface: ordem das telas, validações e contas. Testes em flow.test.ts. */

import type { Asked } from '@/lib/steps/types';
import { formatNumber } from '../lib/format.ts';
import { routineFrom, USUAL_ROUTINE, type Planned } from '../nutrition/routine.ts';
import { usernameProblem } from '../profile/username.ts';

export type Sex = 'masculino' | 'feminino' | 'outro' | 'nao_dizer';
export type Goal = 'perder' | 'ganhar' | 'recomposicao' | 'manter' | 'nao_sei';
export type Modality = 'gym' | 'run' | 'crossfit' | 'home';
export type Level = 'iniciante' | 'intermediario' | 'avancado';
export type Muscle = 'peito' | 'ombros' | 'bracos' | 'abdomen' | 'costas' | 'gluteos' | 'pernas' | 'panturrilhas';
export type BirthDate = { day: number; month: number; year: number };

export type Answers = {
  name: string;
  /** O @, sem o @. */
  username: string;
  birth: BirthDate;
  /** Só quem a pessoa aceita vê o perfil e os posts. Já vem ligado. */
  privateAccount: boolean;
  sex: Sex | null;
  source: string | null;
  goal: Goal | null;
  /**
   * Autorização para guardar corpo e alergias (dado sensível). Vale ao responder à silhueta ou à altura, com o aviso na própria tela.
   * `null`: ainda não chegou lá. `false`: preferiu não informar.
   */
  bodyConsent: boolean | null;
  bodyShape: number | null;
  heightCm: number;
  heightUnit: 'cm' | 'ft';
  weightKg: number;
  weightUnit: 'kg' | 'lb';
  targetKg: number | null;
  paceKg: number | null;
  modalities: Modality[];
  level: Level | null;
  /** Vazio = corpo todo por igual. */
  muscles: Muscle[];
  /** 0 = segunda … 6 = domingo. */
  days: number[];
  minutes: number;
  place: string | null;
  activity: string | null;
  /** As refeições do dia, com o horário de cada uma. */
  routine: Planned[];
  dietStyle: string;
  restrictions: string[];
  allergies: string[];
  notifications: boolean;
  /** O que a pessoa liberou na tela do Apple Saúde ou na do contador do celular. Nada é lido antes de a conta existir. */
  health: Asked | null;
};

export const EMPTY_ANSWERS: Answers = {
  name: '',
  username: '',
  birth: { day: 15, month: 6, year: 2000 },
  privateAccount: true,
  sex: null,
  source: null,
  goal: null,
  bodyConsent: null,
  bodyShape: null,
  heightCm: 170,
  heightUnit: 'cm',
  weightKg: 70,
  weightUnit: 'kg',
  targetKg: null,
  paceKg: null,
  modalities: [],
  level: null,
  muscles: [],
  days: [],
  minutes: 60,
  place: null,
  activity: null,
  routine: USUAL_ROUTINE,
  dietStyle: 'flexivel',
  restrictions: [],
  allergies: [],
  notifications: false,
  health: null,
};

const ALL_STEPS = [
  'cap-comeco', 'nome', 'usuario', 'aniversario', 'sexo', 'origem', 'sequencia', 'comunidade', 'privacidade',
  'cap-objetivo', 'objetivo', 'biotipo', 'altura', 'peso', 'meta', 'ritmo', 'projecao',
  'cap-treino', 'modalidades', 'experiencia', 'musculos', 'rotina', 'local', 'dia-a-dia',
  'cap-prato', 'refeicoes', 'alimentacao',
  'cap-contas', 'cap-numeros', 'resumo', 'planos',
  'avisos', 'saude', 'conta',
] as const;
export type StepId = (typeof ALL_STEPS)[number];
export const FIRST_STEP: StepId = ALL_STEPS[0];

export const isChapter = (step: StepId) => step.startsWith('cap-');

/** Somem para quem prefere não informar. A silhueta e a altura ficam: é nelas que a pessoa muda de ideia. */
const BODY_STEPS: StepId[] = ['peso', 'meta', 'ritmo', 'projecao'];
/** Os números do dia dependem do peso e da altura. */
const NUMBER_STEPS: StepId[] = ['cap-contas', 'cap-numeros', 'resumo'];

export function visibleSteps(a: Answers): StepId[] {
  const range = targetRange(a);
  const hasTarget = range !== null && a.targetKg !== null && a.targetKg !== a.weightKg;
  return ALL_STEPS.filter((step) => {
    if (BODY_STEPS.includes(step) && a.bodyConsent === false) return false;
    if (NUMBER_STEPS.includes(step) && a.bodyConsent !== true) return false;
    if (step === 'meta') return range !== null;
    if (step === 'ritmo' || step === 'projecao') return hasTarget;
    // Só corrida: não faz sentido escolher músculos.
    if (step === 'musculos') return a.modalities.some((m) => m !== 'run');
    return true;
  });
}

export function nextStep(step: StepId, a: Answers): StepId | null {
  const steps = visibleSteps(a);
  return steps[steps.indexOf(step) + 1] ?? null;
}

/** Ao voltar, os capítulos e o percurso dos números são pulados: eles avançam sozinhos e prenderiam a pessoa. */
export function previousStep(step: StepId, a: Answers): StepId | null {
  const steps = visibleSteps(a);
  return steps.slice(0, steps.indexOf(step)).reverse().find((s) => !isChapter(s)) ?? null;
}

export function progress(step: StepId, a: Answers): number {
  const steps = visibleSteps(a).filter((s) => !isChapter(s));
  return (steps.indexOf(step) + 1) / steps.length;
}

// ---------- Nome e idade ----------

export const isFullName = (name: string) =>
  name.trim().split(/\s+/).filter((part) => part.length > 0).length >= 2;

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? '';

export const daysInMonth = (month: number, year: number) => new Date(year, month, 0).getDate();

export function ageOn(birth: BirthDate, today: Date): number {
  const month = today.getMonth() + 1;
  const hadBirthday = month > birth.month || (month === birth.month && today.getDate() >= birth.day);
  return today.getFullYear() - birth.year - (hadBirthday ? 0 : 1);
}

/** Como nos Termos de Uso. */
export const MIN_AGE = 16;
/** Até aqui valem a faixa de peso e a conta do repouso de adolescente. */
export const ADULT_AGE = 18;

// ---------- Tempo de treino ----------

/** De 10 em 10 minutos, até 3 horas. */
export const DURATIONS = Array.from({ length: 18 }, (_, i) => (i + 1) * 10);
export const durationIndex = (minutes: number) => clamp(Math.round(minutes / 10) - 1, { min: 0, max: DURATIONS.length - 1 });
export function durationText(minutes: number): string {
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  return [h > 0 && `${h} h`, m > 0 && `${m} min`].filter(Boolean).join(' ');
}

/** Respostas guardadas no aparelho, talvez por uma versão antiga do app: completa os campos novos e acerta o tempo, que antes podia ser 45. */
export function restore({ meals, ...saved }: Partial<Answers> & { meals?: string[] }): Answers {
  const answers = { ...EMPTY_ANSWERS, ...(meals && { routine: routineFrom(meals) }), ...saved };
  return { ...answers, minutes: DURATIONS[durationIndex(answers.minutes)] ?? EMPTY_ANSWERS.minutes };
}

// ---------- Peso: limites de segurança ----------

/** Menor peso que o app aceita como meta: IMC 18,5, o limite inferior da faixa saudável para adultos. */
const HEALTHY_BMI_MIN = 18.5;
const half = (n: number) => Math.round(n * 2) / 2;

export const minHealthyKg = (heightCm: number) => Math.ceil(HEALTHY_BMI_MIN * (heightCm / 100) ** 2 * 2) / 2;

export type Range = { min: number; max: number };

/**
 * Onde a faixa saudável acaba. Adulto: IMC 25. Com 16 e 17 anos, o limite da OMS (IMC por idade, +1 desvio-padrão), de meio em meio ano, dos 16 aos 18:
 * https://www.who.int/tools/growth-reference-data-for-5to19-years/indicators/bmi-for-age
 */
const ADULT_BMI_MAX = 25;
const TEEN_BMI_MAX = { masculino: [23.5, 23.9, 24.3, 24.6, ADULT_BMI_MAX], feminino: [24.1, 24.3, 24.5, 24.6, ADULT_BMI_MAX] };
function healthyBmiMax(sex: Sex | null, birth: BirthDate, today: Date): number {
  const months = (today.getFullYear() - birth.year) * 12 + today.getMonth() + 1 - birth.month - (today.getDate() < birth.day ? 1 : 0);
  if (months >= ADULT_AGE * 12) return ADULT_BMI_MAX;
  const at = Math.max(0, (months - MIN_AGE * 12) / 6);
  const on = (line: number[]) => line[Math.floor(at)]! + (line[Math.floor(at) + 1]! - line[Math.floor(at)]!) * (at % 1);
  if (sex === 'masculino' || sex === 'feminino') return on(TEEN_BMI_MAX[sex]);
  // Sem saber o sexo, vale o limite mais alto: o app prefere perguntar a mais.
  return Math.max(on(TEEN_BMI_MAX.masculino), on(TEEN_BMI_MAX.feminino));
}

/** Antes de emagrecer: o peso passa da faixa saudável, já está nela, ou é baixo a ponto de não haver meta segura? */
export type WeightPlace = 'acima' | 'faixa' | 'baixo';
export function weightPlace(a: Pick<Answers, 'sex' | 'birth' | 'heightCm' | 'weightKg'>, today: Date): WeightPlace {
  if (a.weightKg / (a.heightCm / 100) ** 2 >= healthyBmiMax(a.sex, a.birth, today)) return 'acima';
  return targetRange({ goal: 'perder', heightCm: a.heightCm, weightKg: a.weightKg }) ? 'faixa' : 'baixo';
}

/** Metas possíveis para o objetivo. null = o objetivo não tem meta de peso ou não há meta segura. */
export function targetRange(a: Pick<Answers, 'goal' | 'heightCm' | 'weightKg'>): Range | null {
  const floor = minHealthyKg(a.heightCm);
  if (a.goal === 'perder') {
    const max = half(a.weightKg - 0.5);
    return max >= floor ? { min: floor, max } : null;
  }
  if (a.goal === 'ganhar') return { min: half(a.weightKg + 0.5), max: half(a.weightKg + 30) };
  if (a.goal === 'recomposicao') {
    return { min: Math.min(a.weightKg, Math.max(floor, half(a.weightKg - 10))), max: half(a.weightKg + 10) };
  }
  return null;
}

/** Perda por semana, no máximo. Com menos de 18 anos, metade. */
export const maxLossKg = (age: number) => (age < ADULT_AGE ? 0.5 : 1);

/** Ritmo por semana: perda de até 1% do peso, sem passar de `maxLossKg`; ganho de até 0,5 kg. */
export function paceRange(a: Pick<Answers, 'weightKg' | 'targetKg'>, age: number): Range {
  const losing = (a.targetKg ?? a.weightKg) < a.weightKg;
  if (!losing) return { min: 0.1, max: 0.5 };
  return { min: 0.2, max: Math.min(maxLossKg(age), Math.floor(a.weightKg * 0.01 * 10) / 10) };
}

export const clamp = (n: number, { min, max }: Range) => Math.min(max, Math.max(min, n));

export function projection(a: Pick<Answers, 'weightKg' | 'targetKg' | 'paceKg'>, today: Date) {
  const diff = Math.abs((a.targetKg ?? a.weightKg) - a.weightKg);
  const pace = a.paceKg ?? 0;
  if (diff === 0 || pace <= 0) return null;
  // Arredonda antes de subir, para 5 / 0,5 não virar 11 semanas por erro de ponto flutuante.
  const weeks = Math.ceil(Number((diff / pace).toFixed(6)));
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + weeks * 7);
  return { weeks, date };
}

/** Quilos viram texto na unidade escolhida: "67,5 kg" ou "149 lb". O app sempre guarda em quilos. */
export const LB_PER_KG = 2.20462;
export function formatWeight(kg: number, unit: Answers['weightUnit']): string {
  if (unit === 'lb') return String(Math.round(kg * LB_PER_KG));
  return formatNumber(Math.round(kg * 10) / 10);
}

export function formatHeight(cm: number, unit: Answers['heightUnit']): string {
  if (unit === 'cm') return `${cm}`;
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}'${inches % 12}"`;
}

// ---------- Escolhas ----------

/** Liga ou desliga um item. Com `max`, ignora o toque quando a lista já está cheia. */
export function toggle<T>(list: T[], item: T, max = Infinity): T[] {
  if (list.includes(item)) return list.filter((i) => i !== item);
  return list.length >= max ? list : [...list, item];
}

export function canContinue(step: StepId, a: Answers, today: Date): boolean {
  switch (step) {
    case 'nome': return isFullName(a.name);
    case 'usuario': return usernameProblem(a.username) === null;
    case 'aniversario': return ageOn(a.birth, today) >= MIN_AGE;
    case 'sexo': return a.sex !== null;
    case 'origem': return a.source !== null;
    case 'objetivo': return a.goal !== null;
    case 'biotipo': return a.bodyShape !== null;
    case 'modalidades': return a.modalities.length > 0;
    case 'experiencia': return a.level !== null;
    case 'musculos': return a.muscles.length > 0;
    case 'rotina': return a.days.length > 0;
    case 'local': return a.place !== null;
    case 'dia-a-dia': return a.activity !== null;
    default: return true;
  }
}

// ---------- O que vai para a conta ----------

/** Separa as respostas em dois documentos privados. Os dados do corpo só existem com a autorização. */
export function answersToSave(a: Answers) {
  const steps = visibleSteps(a);
  const general = {
    name: a.name.trim().replace(/\s+/g, ' '),
    birth: a.birth,
    sex: a.sex,
    source: a.source,
    goal: a.goal,
    modalities: a.modalities,
    level: a.level,
    muscles: steps.includes('musculos') ? a.muscles : [],
    days: a.days,
    minutes: a.minutes,
    place: a.place,
    activity: a.activity,
    routine: a.routine,
    // Só os tipos: é o que as versões antigas do app leem.
    meals: [...new Set(a.routine.map((m) => m.kind))],
    dietStyle: a.dietStyle,
    restrictions: a.restrictions,
    notifications: a.notifications,
  };
  if (a.bodyConsent !== true) return { general, body: null };
  // Respostas de telas que deixaram de aparecer (trocou de objetivo, por exemplo) não são salvas.
  const body = {
    bodyShape: a.bodyShape,
    heightCm: a.heightCm,
    heightUnit: a.heightUnit,
    weightKg: a.weightKg,
    weightUnit: a.weightUnit,
    targetKg: steps.includes('meta') ? a.targetKg : null,
    paceKg: steps.includes('ritmo') ? a.paceKg : null,
    allergies: a.allergies,
  };
  return { general, body };
}
