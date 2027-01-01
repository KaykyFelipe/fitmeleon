/** As porções da dieta montada pela IA: ela escolhe as comidas, e a conta é daqui. Lógica pura, com testes em fit.test.ts. */
import { foodOf, snap, sumOf, usualGrams, type Food, type Group, type Item, type Values } from './foods.ts';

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

export type Picked = { food: string; grams: number; /** Os números da marca, quando há uma. */ v?: Values };
type Part = { f: Food; role: Role; /** A porção da IA. */ from: number; grams: number; low: number; high: number };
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

/** O quanto o dia está longe da meta. As calorias pesam mais, e mudar muito a porção que a IA escolheu também custa um pouco. */
function missed(parts: Part[], had: number[], goals: Targets): number {
  const off = ([0, 1, 2, 3] as const).map((i) => (had[i]! + total(parts, i)) / Math.max(1, [goals.kcal, goals.proteinG, goals.carbsG, goals.fatG][i]!) - 1);
  return 3 * off[0]! ** 2 + off[1]! ** 2 + off[2]! ** 2 + off[3]! ** 2 + parts.reduce((sum, p) => sum + (p.role ? 0.0004 * Math.log(p.grams / p.from) ** 2 : 0), 0);
}
const STEPS = [0.6, 0.75, 0.85, 0.93, 1.07, 1.15, 1.3, 1.6];
/** Já em medidas de cozinha: mexe em um alimento por vez, ou em dois ao mesmo tempo, enquanto o dia chegar mais perto da meta. */
function polish(parts: Part[], had: number[], goals: Targets, pairs: boolean) {
  for (const p of parts) {
    const from = p.grams;
    p.grams = serve(p.f, from).grams;
    // Arredondar não pode passar do que cabe em uma refeição: nada de dois mamões.
    for (let by = 0.9; by > 0.3 && p.grams > p.high * 1.05; by -= 0.1) p.grams = serve(p.f, from * by).grams;
  }
  const free = parts.filter((p) => p.role);
  const sizes = (p: Part) => [...new Set(STEPS.map((by) => serve(p.f, between(p.grams * by, p.low, p.high)).grams))].filter((g) => g !== p.grams && g <= p.high * 1.05);
  let best = missed(parts, had, goals);
  for (let turn = 0; turn < 12; turn++) {
    const from = best;
    for (const p of free) {
      let keep = p.grams;
      for (const grams of sizes(p)) {
        p.grams = grams;
        const now = missed(parts, had, goals);
        if (now < best - 1e-6) [best, keep] = [now, grams];
      }
      p.grams = keep;
    }
    if (from - best > 1e-5) continue;
    if (!pairs) break;
    // Um sozinho não melhora mais: um sobe enquanto o outro desce.
    for (const [i, a] of free.entries()) for (const b of free.slice(i + 1)) {
      let keep = [a.grams, b.grams] as const;
      const [as, bs] = [sizes(a), sizes(b)];
      for (const x of as) for (const y of bs) {
        [a.grams, b.grams] = [x, y];
        const now = missed(parts, had, goals);
        if (now < best - 1e-6) [best, keep] = [now, [x, y]];
      }
      [a.grams, b.grams] = keep;
    }
    if (from - best < 1e-5) break;
  }
  return best;
}

/** O que entra quando as porções chegam ao máximo e ainda falta. Só o que combina com a hora. */
const MORE: Record<'light' | 'main', string[]> = {
  light: ['iogurte-natural', 'ovo-cozido', 'queijo-minas', 'banana', 'maca', 'pao-integral', 'tapioca', 'suco-de-laranja', 'castanha-de-caju', 'pasta-de-amendoim', 'abacate', 'proteina-vegana'],
  main: ['arroz-branco', 'batata', 'mandioca', 'feijao-carioca', 'ovo-cozido', 'frango-grelhado', 'tofu-firme', 'azeite'],
};
/** Dia nenhum precisa de mais do que isto. */
const MOST_MORE = 4;
/** Perto o bastante: 5% em cada número. */
const near = (parts: Part[], had: number[], goals: Targets) => [goals.kcal, goals.proteinG, goals.carbsG, goals.fatG].every((n, i) => Math.abs((had[i]! + total(parts, i as 0)) / Math.max(1, n) - 1) <= 0.05);
const family = (f: Food) => (f.has?.includes('ovo') ? 'ovo' : f.has?.includes('frango') ? 'frango' : f.group === 'feijao' ? 'feijao' : f.id.split('-')[0]!);
const partOf = (f: Food, grams: number): Part => {
  const most = mostGrams(f);
  const from = between(grams, 1, most);
  return { f, role: roleOf(f), from, grams: from, low: from * 0.5, high: Math.min(most, from * 2) };
};

/** Os alimentos que cabem neste prato: nada repetido, e um só pão ou acompanhamento no café e no lanche. */
function fitting(parts: Part[], main: boolean, ok: (f: Food) => boolean): Food[] {
  const has = new Set(parts.map((p) => family(p.f)));
  const starch = parts.some((p) => p.f.group === 'pao' || p.f.group === 'carbo');
  return MORE[main ? 'main' : 'light'].map((id) => foodOf(id)!).filter((f) => {
    if (!f || !ok(f) || has.has(family(f))) return false;
    // O pó vegetal é só para quem não pode com iogurte.
    if (f.id === 'proteina-vegana' && ok(foodOf('iogurte-natural')!)) return false;
    if (main) return f.group !== 'proteina' || !parts.some((p) => p.f.group === 'proteina' && p.f.has?.length && family(p.f) !== 'ovo') || f.id === 'ovo-cozido';
    if (f.group === 'pao' || f.group === 'carbo') return !starch;
    if (f.group === 'laticinio' || f.group === 'fruta') return !parts.some((p) => p.f.group === f.group);
    return f.id !== 'pasta-de-amendoim' || starch;
  });
}

/** Que refeições são estas e o que pode entrar nelas. Sem isto, só as porções mudam. */
export type Room = { kinds: string[]; ok: (f: Food) => boolean };

/**
 * Um dia por opção, com as comidas que a IA escolheu e as porções que fecham calorias, proteína, carboidrato e gordura da pessoa. As
 * quantidades dela são o ponto de partida e nunca mudam demais: quando não bastam, entra um alimento comum que combine com a refeição. Sem
 * metas, valem as dela, arredondadas para medidas de cozinha.
 */
export function fitDiet(meals: Picked[][][], goals: Targets | null, room?: Room): Item[][][] {
  const done: Item[][][] = meals.map(() => []);
  const days = Math.max(0, ...meals.map((m) => m.length));
  for (let k = 0; k < days; k++) {
    // Quem tem menos opções repete a última: ela já está resolvida.
    const fixed = meals.flatMap((m, i) => (m[k] ? [] : (done[i]!.at(-1) ?? [])));
    const had = sumOf(fixed);
    let parts = meals.map((m) => (m[k] ?? []).flatMap(({ food, grams, v }): Part[] => {
      const f = foodOf(food);
      return f ? [partOf(v ? { ...f, v } : f, grams)] : [];
    }));
    if (goals) {
      /** `pairs` é a busca fina, só para o dia que vale: nas tentativas, a rápida basta. */
      const solve = (day: Part[][], pairs: boolean) => {
        const all = day.flat();
        settle(all, fixed, goals);
        return polish(all, had, goals, pairs);
      };
      const copy = (day: Part[][]) => day.map((m) => m.map((p) => ({ ...p, grams: p.from })));
      let best = solve(parts, true);
      const grown = new Set<number>();
      for (let more = 0; room && more < MOST_MORE && !near(parts.flat(), had, goals); more++) {
        let found: { day: Part[][]; at: number; off: number } | null = null;
        for (const [i, m] of parts.entries()) {
          if (!m.length || grown.has(i)) continue;
          for (const f of fitting(m, room.kinds[i] === 'almoco' || room.kinds[i] === 'jantar', room.ok)) {
            const day = copy(parts);
            day[i]!.push(partOf(f, usualGrams(f)));
            const off = solve(day, false);
            if (off < (found?.off ?? best * 0.8)) found = { day, at: i, off };
          }
        }
        if (!found) break;
        parts = found.day;
        best = polish(parts.flat(), had, goals, true);
        grown.add(found.at);
      }
    }
    meals.forEach((m, i) => m[k] && done[i]!.push(parts[i]!.map((p) => serve(p.f, p.grams))));
  }
  return done;
}
