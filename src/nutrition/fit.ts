/** As porções da dieta montada pela IA: ela escolhe as comidas, e a conta é daqui. Lógica pura, com testes em fit.test.ts. */
import { foodOf, snap, sumOf, usualGrams, type Food, type Group, type Item } from './foods.ts';

/** Quantas porções comuns cabem em uma refeição, no máximo. Precisando de mais, entra outro alimento ou outra refeição. */
const TIMES: Record<Group, number> = {
  carbo: 1.8, pao: 2, feijao: 1.8, proteina: 1.8, laticinio: 1.5, fruta: 1.6, legume: 2.5, gordura: 1.7, castanha: 1.5, suplemento: 1.5, prato: 1.8, doce: 1.3, bebida: 1.5, molho: 2, lanche: 1.5,
};
export const mostGrams = (f: Food) => Math.round(usualGrams(f) * TIMES[f.group]);

/** Contados um a um: nada de meio ovo em uma sugestão. */
const WHOLE = new Set(['un', 'fatia', 'pote', 'med', 'folha', 'lata']);
/** Uma quantidade que se mede na cozinha: unidades inteiras, medidas caseiras ou gramas de dez em dez. */
export function serve(f: Food, grams: number): Item {
  const [key, weight] = f.units[0]!;
  if (WHOLE.has(key) && f.group !== 'carbo') return { food: f.id, grams: Math.max(1, Math.round(grams / weight)) * weight, unit: 0 };
  if (f.group === 'proteina' || f.group === 'carbo') return { food: f.id, grams: Math.max(20, Math.round(grams / 10) * 10), unit: null };
  return { food: f.id, ...snap(f, grams) };
}

type Role = 1 | 2 | 3 | null;
/** O que o alimento mais traz: proteína, carboidrato ou gordura. Salada, doce, bebida e molho ficam como a IA deixou. */
function roleOf(f: Food): Role {
  if (f.group === 'legume' || f.group === 'bebida' || f.group === 'molho' || f.group === 'doce' || f.group === 'lanche') return null;
  const [kcal, p, , fat] = f.v;
  if (kcal <= 0) return null;
  if (f.group === 'proteina' || f.group === 'suplemento' || (p * 4) / kcal > 0.4) return 1;
  return (fat * 9) / kcal > 0.55 ? 3 : 2;
}

export type Picked = { food: string; grams: number };
type Part = { f: Food; role: Role; grams: number; low: number; high: number };
type Targets = { kcal: number; proteinG: number; carbsG: number; fatG: number };
const between = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const total = (parts: Part[], at: 0 | 1 | 2 | 3) => parts.reduce((sum, p) => sum + (p.f.v[at] * p.grams) / 100, 0);

function settle(parts: Part[], fixed: Item[], goals: Targets) {
  const had = sumOf(fixed);
  const aim = [goals.kcal, goals.proteinG, goals.carbsG, goals.fatG].map((n, i) => Math.max(1, n - had[i]!));
  const pull = (role: Role, by: number) => parts.forEach((p) => p.role === role && (p.grams = between(p.grams * by, p.low, p.high)));
  // Cada volta acerta um nutriente de cada vez e, no fim, as calorias do dia pelo carboidrato.
  for (let turn = 0; turn < 30; turn++) {
    for (const role of [1, 3, 2] as const) pull(role, between(aim[role]! / Math.max(1, total(parts, role)), 0.8, 1.25) ** 0.6);
    pull(2, between(aim[0]! / Math.max(1, total(parts, 0)), 0.8, 1.25) ** 0.8);
  }
  // Com o carboidrato no limite, o que ainda falta ou sobra se divide pelo prato inteiro.
  for (let turn = 0; turn < 10; turn++) for (const role of [1, 2, 3] as const) pull(role, between(aim[0]! / Math.max(1, total(parts, 0)), 0.9, 1.1));
}

/**
 * Um dia por opção, com as comidas que a IA escolheu e as porções perto dos números da pessoa. As quantidades dela são o ponto de partida e
 * nunca mudam demais. Sem metas, valem as dela, arredondadas para medidas de cozinha.
 */
export function fitDiet(meals: Picked[][][], goals: Targets | null): Item[][][] {
  const done: Item[][][] = meals.map(() => []);
  const days = Math.max(0, ...meals.map((m) => m.length));
  for (let k = 0; k < days; k++) {
    // Quem tem menos opções repete a última: ela já está resolvida.
    const fixed = meals.flatMap((m, i) => (m[k] ? [] : (done[i]!.at(-1) ?? [])));
    const parts = meals.map((m) => (m[k] ?? []).flatMap(({ food, grams }): Part[] => {
      const f = foodOf(food);
      if (!f) return [];
      const most = mostGrams(f);
      const from = between(grams, 1, most);
      return [{ f, role: roleOf(f), grams: from, low: from * 0.55, high: Math.min(most, from * 1.7) }];
    }));
    if (goals) settle(parts.flat(), fixed, goals);
    meals.forEach((m, i) => m[k] && done[i]!.push(parts[i]!.map((p) => serve(p.f, p.grams))));
  }
  return done;
}
