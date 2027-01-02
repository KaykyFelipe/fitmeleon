/**
 * As refeições da pessoa: como nascem, como mudam e o que ela já comeu no dia. Lógica pura, com testes em diet.test.ts.
 *
 * As opções prontas saem de modelos simples, com as porções ajustadas aos números de needs.ts. São sugestão, e não prescrição: tudo dá para trocar.
 */
import { formatNumber } from '../lib/format.ts';
import { fitDiet, mostGrams, serve } from './fit.ts';
import { allowed, foodOf, foodOfItem, nameOf, OWN, sumOf, usualGrams, type Avoid, type Food, type Item, type Tag, type Values } from './foods.ts';
import { isKind, isTime, MEAL_KINDS, PRESETS, sameMeal, type MealKind, type Move, type Planned } from './routine.ts';

export { isKind, isTime, MEAL_KINDS, type MealKind };

export type Option = { id: string; items: Item[]; /** Foi a pessoa que fez ou acrescentou: refazer a dieta não tira. */ own?: true };
export type Meal = { id: string; kind: MealKind; name: string; time: string; options: Option[] };
export type Change = 'sem_frango' | 'barata' | 'rapida' | 'sem_leite' | 'noite' | 'menos' | 'outras';
/** O que ela respondeu na conversa com o Leon. `said`: o que escreveu em cada pergunta. `never`: alimentos que recusou por escrito. */
export type Wishes = {
  likes: string[]; no: string[]; fruit: 'almoco' | 'lanche' | 'nao' | ''; sweet: 'almoco' | 'jantar' | 'nao' | ''; day: 'marmita' | 'casa' | 'fora' | ''; cheap: boolean;
  said: Partial<Record<'likes' | 'no' | 'shrimp' | 'fruit' | 'sweet' | 'day' | 'more', string>>; never: string[];
};
export type Diet = { meals: Meal[]; /** O que a pessoa pediu para mudar. */ changes: Change[]; wishes?: Wishes };
/** Metas do dia. `null` para quem não informou o corpo. */
export type Goals = { kcal: number; proteinG: number; carbsG: number; fatG: number } | null;

export const MAX_MEALS = 10;
export const MAX_OPTIONS = 5;
export const MAX_ITEMS = 20;

// ---------- Modelos ----------

type Role = 'p' | 'c' | 'f' | 'x';
/** O papel do alimento (proteína, carboidrato, gordura ou fixo) e quem entra se a pessoa não puder com o primeiro. */
type Slot = [Role, ...string[]];
type Model = { slots: Slot[]; quick?: true; cheap?: true };
const m = (...slots: Slot[]): Model => ({ slots });
const quick = (...slots: Slot[]): Model => ({ slots, quick: true });
const cheap = (...slots: Slot[]): Model => ({ slots, cheap: true });
const easy = (...slots: Slot[]): Model => ({ slots, quick: true, cheap: true });

const BEANS: Slot = ['x', 'feijao-carioca', 'lentilha'];
const OIL: Slot = ['f', 'azeite'];
const VEGAN_P = ['tofu-firme', 'grao-de-bico', 'lentilha'];
const MODELS: Record<MealKind, Model[]> = {
  cafe: [
    easy(['p', 'ovo-cozido', ...VEGAN_P], ['c', 'pao-integral', 'pao-frances', 'tapioca'], ['x', 'banana'], ['f', 'mucarela', 'pasta-de-amendoim', 'abacate'], ['x', 'cafe']),
    quick(['p', 'iogurte-natural', 'proteina-vegana', 'grao-de-bico'], ['c', 'aveia', 'tapioca'], ['x', 'morango'], ['f', 'pasta-de-amendoim', 'chia']),
    easy(['c', 'cuscuz-de-milho'], ['p', 'ovo-mexido', 'ovo-cozido', ...VEGAN_P], ['x', 'mamao'], ['x', 'cafe']),
    cheap(['c', 'tapioca'], ['p', 'queijo-minas', 'frango-desfiado', ...VEGAN_P], ['x', 'laranja'], ['x', 'cafe']),
    easy(['c', 'pao-frances', 'tapioca'], ['p', 'ovo-mexido', 'ovo-cozido', ...VEGAN_P], ['f', 'manteiga', 'abacate'], ['x', 'maca'], ['x', 'cafe']),
  ],
  lanche: [
    quick(['p', 'iogurte-natural', 'proteina-vegana'], ['c', 'banana'], ['x', 'aveia', 'bolacha-de-arroz'], ['f', 'castanha-de-caju', 'semente-de-girassol']),
    quick(['c', 'pao-integral', 'pao-frances', 'tapioca'], ['p', 'frango-desfiado', 'atum-em-lata', 'queijo-minas', ...VEGAN_P], ['x', 'maca']),
    easy(['p', 'ovo-cozido', ...VEGAN_P], ['c', 'banana'], ['x', 'pao-integral', 'tapioca']),
    quick(['p', 'whey-protein', 'proteina-vegana', 'ovo-cozido'], ['c', 'aveia', 'banana-da-terra'], ['x', 'banana']),
    easy(['c', 'pao-frances', 'tapioca'], ['p', 'queijo-minas', 'ovo-cozido', ...VEGAN_P], ['x', 'laranja']),
  ],
  pre_treino: [
    easy(['c', 'banana'], ['x', 'aveia', 'tapioca'], ['x', 'cafe']),
    easy(['c', 'pao-frances', 'tapioca'], ['p', 'ovo-cozido', 'queijo-minas', 'homus'], ['x', 'maca']),
    cheap(['c', 'batata-doce'], ['p', 'frango-desfiado', 'ovo-cozido', ...VEGAN_P]),
  ],
  almoco: [
    cheap(['c', 'arroz-branco'], BEANS, ['p', 'frango-grelhado', 'ovo-cozido', ...VEGAN_P], ['x', 'brocolis'], OIL),
    m(['c', 'arroz-integral'], BEANS, ['p', 'patinho', 'tilapia', 'ovo-cozido', ...VEGAN_P], ['x', 'tomate'], ['x', 'alface'], OIL),
    m(['c', 'macarrao', 'batata'], ['p', 'carne-moida', 'atum-em-lata', 'ovo-cozido', ...VEGAN_P], ['x', 'molho-de-tomate'], ['x', 'alface'], OIL),
    m(['c', 'batata-doce'], ['p', 'tilapia', 'frango-grelhado', 'ovo-cozido', ...VEGAN_P], ['x', 'cenoura-cozida'], ['x', 'alface'], OIL),
    easy(['c', 'arroz-branco'], ['x', 'feijao-preto', 'lentilha'], ['p', 'ovo-frito', 'sardinha-em-lata', ...VEGAN_P], ['x', 'tomate'], ['x', 'couve']),
    easy(['c', 'arroz-branco'], BEANS, ['p', 'atum-em-lata', 'ovo-cozido', ...VEGAN_P], ['x', 'cenoura'], ['x', 'alface'], OIL),
  ],
  pos_treino: [
    quick(['p', 'whey-protein', 'proteina-vegana', 'ovo-cozido'], ['c', 'banana'], ['x', 'aveia', 'tapioca']),
    easy(['c', 'tapioca'], ['p', 'ovo-mexido', 'ovo-cozido', ...VEGAN_P], ['x', 'laranja']),
    cheap(['c', 'batata-doce'], ['p', 'frango-desfiado', 'ovo-cozido', ...VEGAN_P]),
  ],
  jantar: [
    m(['c', 'batata'], ['p', 'patinho', 'tilapia', 'ovo-cozido', ...VEGAN_P], ['x', 'alface'], ['x', 'tomate'], OIL),
    m(['c', 'arroz-branco'], ['p', 'tilapia', 'frango-grelhado', 'ovo-cozido', ...VEGAN_P], ['x', 'abobrinha-refogada'], ['x', 'cenoura-cozida'], OIL),
    easy(['c', 'pao-integral', 'pao-frances', 'tapioca'], ['p', 'ovo-mexido', 'ovo-cozido', ...VEGAN_P], ['x', 'tomate'], ['x', 'alface']),
    cheap(['c', 'mandioca'], ['p', 'frango-desfiado', 'carne-moida', 'ovo-cozido', ...VEGAN_P], ['x', 'couve'], OIL),
    easy(['c', 'cuscuz-de-milho'], ['p', 'sardinha-em-lata', 'atum-em-lata', 'ovo-cozido', ...VEGAN_P], ['x', 'tomate'], OIL),
    m(['c', 'macarrao', 'batata'], ['p', 'frango-grelhado', 'tilapia', 'ovo-cozido', ...VEGAN_P], ['x', 'brocolis'], OIL),
  ],
  ceia: [
    easy(['p', 'iogurte-natural', 'tofu'], ['c', 'mamao'], ['f', 'chia']),
    easy(['c', 'aveia', 'bolacha-de-arroz'], ['p', 'leite-integral', 'bebida-de-soja', 'leite-de-coco']),
    quick(['p', 'cottage', 'ovo-cozido', 'homus'], ['c', 'morango', 'maca']),
  ],
};
/** Quanto do dia fica em cada refeição: proteína, carboidrato e gordura. */
const SHARE: Record<MealKind, [number, number, number]> = {
  cafe: [20, 22, 24], lanche: [12, 13, 12], pre_treino: [5, 12, 4], almoco: [31, 29, 30], pos_treino: [15, 13, 5], jantar: [28, 24, 27], ceia: [7, 6, 8],
};
/** Bem mais em conta que o original, sem mudar a refeição. */
const CHEAPER: Record<string, string> = { patinho: 'carne-moida', 'whey-protein': 'ovo-cozido', tilapia: 'sardinha-em-lata', 'castanha-de-caju': 'amendoim', morango: 'banana', 'arroz-integral': 'arroz-branco', azeite: 'oleo-de-soja', brocolis: 'couve', 'iogurte-natural': 'ovo-cozido' };

const CHANGE_TAGS: Partial<Record<Change, Tag[]>> = { sem_frango: ['frango'], sem_leite: ['leite', 'leiteSL'] };
export const CHANGES: { id: Change; label: string }[] = [
  { id: 'sem_frango', label: 'Sem frango' }, { id: 'barata', label: 'Mais barata' }, { id: 'rapida', label: 'Rápida de fazer' }, { id: 'sem_leite', label: 'Sem leite' },
  { id: 'noite', label: 'Mais comida à noite' }, { id: 'menos', label: 'Menos refeições' }, { id: 'outras', label: 'Outras comidas' },
];
/** O que evitar, somando o que a pessoa pediu na dieta. */
export const withChanges = (avoid: Avoid, changes: Change[]): Avoid => new Set([...avoid, ...changes.flatMap((c) => CHANGE_TAGS[c] ?? [])]);

// ---------- Montar ----------

/** De quanto a quanto da porção comum a sugestão pode ir. O pão enjoa antes do arroz. */
const RANGE: Record<Role, [number, number]> = { p: [0.4, 2.2], c: [0.35, 2.7], f: [0.5, 2.5], x: [0.5, 2] };
const most = (role: Role, f: Food) => Math.min(mostGrams(f) / usualGrams(f), RANGE[role][1]);
const AT: Record<Exclude<Role, 'x'>, 1 | 2 | 3> = { p: 1, c: 2, f: 3 };

type Target = { p: number; c: number; f: number };
const kcalOf = (t: Target) => t.p * 4 + t.c * 4 + t.f * 9;
type Part = { role: Role; food: Food; size: number };
const amount = (p: Part, at: 0 | 1 | 2 | 3) => (p.food.v[at] * usualGrams(p.food) * p.size) / 100;
const between = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Quem come bastante não resolve tudo com mais do mesmo: entra outro alimento. */
const EXTRA: Record<'p' | 'c' | 'f', { small: string[]; big: string[] }> = {
  p: { small: ['iogurte-natural', 'proteina-vegana', 'ovo-cozido'], big: ['ovo-cozido', 'tofu-firme', 'edamame', 'grao-de-bico'] },
  c: { small: ['banana', 'aveia', 'mamao', 'suco-de-laranja'], big: ['arroz-branco', 'batata', 'mandioca'] },
  f: { small: ['pasta-de-amendoim', 'castanha-de-caju', 'abacate'], big: ['abacate', 'azeite', 'castanha-de-caju'] },
};
const BIG: MealKind[] = ['almoco', 'jantar'];

function solve(parts: Part[], target: Target) {
  const usual = parts.reduce((sum, p) => sum + (p.food.v[0] * usualGrams(p.food)) / 100, 0);
  // Fruta, salada e feijão acompanham o tamanho da refeição, sem exagero.
  const whole = between((kcalOf(target) / Math.max(1, usual)) ** 0.6, RANGE.x[0], RANGE.x[1]);
  for (const p of parts) if (p.role === 'x') p.size = p.food.group === 'bebida' ? 1 : Math.max(0.5, Math.round(whole * 2) / 2);
  // Cada volta acerta um de cada vez, já contando o que os outros trazem.
  for (let turn = 0; turn < 24; turn++)
    for (const part of parts) {
      if (part.role === 'x') continue;
      const at = AT[part.role];
      const rest = parts.reduce((sum, p) => (p === part ? sum : sum + amount(p, at)), 0);
      const one = amount({ ...part, size: 1 }, at);
      part.size = between((target[part.role] - rest) / Math.max(0.1, one), RANGE[part.role][0], most(part.role, part.food));
    }
}

/** Acerta as porções de um modelo com o alvo da refeição. */
function fill(kind: MealKind, model: Model, avoid: Avoid, target: Target | null, saving: boolean): Item[] {
  const used = new Set<string>();
  const pick = (names: string[]) => {
    const food = names.filter((n) => !used.has(n)).map(foodOf).find((f): f is Food => f !== undefined && allowed(f, avoid));
    if (food) used.add(food.id);
    return food;
  };
  const parts = model.slots.flatMap(([role, ...names]): Part[] => {
    const food = pick(saving ? names.flatMap((n) => (CHEAPER[n] ? [CHEAPER[n]!, n] : [n])) : names);
    return food ? [{ role, food, size: 1 }] : [];
  });
  if (!target) return parts.map((p) => ({ food: p.food.id, grams: usualGrams(p.food), unit: 0 }));
  solve(parts, target);
  /** Arroz branco com integral, ou batata com purê, é a mesma coisa duas vezes. */
  const fresh = (names: string[]) => names.filter((n) => !parts.some((p) => p.food.id.slice(0, 4) === n.slice(0, 4)));
  const added = new Set<string>();
  for (let more = 0; more < 2; more++) {
    const lack = (role: 'p' | 'c' | 'f') => target[role] - parts.reduce((sum, p) => sum + amount(p, AT[role]), 0);
    const need = (!added.has('p') && lack('p') > 9 && 'p') || (!added.has('c') && lack('c') > 22 && 'c') || (!added.has('f') && lack('f') > 7 && 'f');
    const food = need && pick(fresh(EXTRA[need][BIG.includes(kind) ? 'big' : 'small']));
    if (!need || !food) break;
    added.add(need);
    parts.push({ role: need, food, size: 1 });
    solve(parts, target);
  }
  // O que faltar ou sobrar de caloria sai do carboidrato ou, sem ele, da proteína.
  const lead = parts.find((p) => p.role === 'c') ?? parts.find((p) => p.role === 'p');
  if (lead) {
    const off = kcalOf(target) - parts.reduce((sum, p) => sum + amount(p, 0), 0);
    lead.size = between(lead.size + off / Math.max(1, amount({ ...lead, size: 1 }, 0)), RANGE.c[0], most('c', lead.food));
  }
  return parts.map((p) => serve(p.food, usualGrams(p.food) * p.size));
}

/** O alvo de cada refeição, com os números do dia divididos entre elas. */
function targets(kinds: MealKind[], goals: Goals, changes: Change[]): (Target | null)[] {
  if (!goals) return kinds.map(() => null);
  const weight = (kind: MealKind, i: 0 | 1 | 2) => {
    const n = SHARE[kind][i];
    if (!changes.includes('noite')) return n;
    return kind === 'jantar' || kind === 'ceia' ? n * 1.45 : n * 0.85;
  };
  const all = [0, 1, 2].map((i) => kinds.reduce((sum, k) => sum + weight(k, i as 0), 0));
  return kinds.map((k) => ({ p: (goals.proteinG * weight(k, 0)) / all[0]!, c: (goals.carbsG * weight(k, 1)) / all[1]!, f: (goals.fatG * weight(k, 2)) / all[2]! }));
}

let made = 0;
/** Só precisa ser único dentro da dieta de uma pessoa. */
export const newKey = () => `${Date.now().toString(36)}${(made++ % 1296).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

function modelsFor(kind: MealKind, changes: Change[]): Model[] {
  const wants = (x: Model) => (changes.includes('rapida') && x.quick ? 2 : 0) + (changes.includes('barata') && x.cheap ? 1 : 0);
  const list = MODELS[kind].map((x, i) => ({ x, i }));
  list.sort((a, b) => wants(b.x) - wants(a.x) || a.i - b.i);
  const all = list.map(({ x }) => x);
  return changes.includes('outras') ? [...all.slice(2), ...all.slice(0, 2)] : all;
}

const byTime = (a: Meal, b: Meal) => (a.time < b.time ? -1 : a.time > b.time ? 1 : 0);
/** Quem sai primeiro quando a pessoa quer menos refeições. */
const LEAVES: MealKind[] = ['ceia', 'pre_treino', 'pos_treino', 'lanche', 'cafe', 'jantar', 'almoco'];

export function buildDiet(kinds: MealKind[], goals: Goals, avoid: Avoid, changes: Change[] = [], before: Meal[] = [], keep: MealKind[] = []): Diet {
  let wanted = kinds.length ? [...new Set(kinds)] : (['cafe', 'almoco', 'jantar'] as MealKind[]);
  if (changes.includes('menos') && wanted.length > 2) {
    const out = LEAVES.find((k) => wanted.includes(k) && !keep.includes(k)) ?? LEAVES.find((k) => wanted.includes(k));
    wanted = wanted.filter((k) => k !== out);
  }
  const no = withChanges(avoid, changes);
  const models = wanted.map((kind) => {
    const all = modelsFor(kind, changes);
    const old = new Set(before.filter((m) => m.kind === kind).flatMap((m) => m.options.flatMap((o) => o.items.map((i) => i.food))));
    if (!old.size) return all;
    // Montando de novo, primeiro os pratos que menos repetem os que ela já tinha.
    const again = (x: Model) => {
      const foods = fill(kind, x, no, null, false).filter((i) => !DRESSING.has(i.food));
      return foods.filter((i) => old.has(i.food)).length / Math.max(1, foods.length);
    };
    return all.map((x) => ({ x, n: again(x) })).sort((a, b) => a.n - b.n).map(({ x }) => x);
  });
  const saving = changes.includes('barata');
  /** Um dia inteiro com a opção `k` de cada refeição, o mais perto que der dos números da pessoa. */
  const dayWith = (k: number): Item[][] => {
    const aim = targets(wanted, goals, changes);
    let best: { items: Item[][]; off: number } | null = null;
    const pull = { p: 1, c: 1, f: 1 };
    for (let turn = 0; turn < 8; turn++) {
      const items = wanted.map((kind, i) => {
        const t = aim[i] && { p: aim[i].p * pull.p, c: aim[i].c * pull.c, f: aim[i].f * pull.f };
        return fill(kind, models[i]![k]!, no, t, saving);
      });
      if (!goals) return items;
      const [kcal, p, c, f] = sumOf(items.flat());
      const off = 6 * Math.abs(1 - kcal / goals.kcal) + 2 * Math.abs(1 - p / goals.proteinG) + Math.abs(1 - c / goals.carbsG) + Math.abs(1 - f / goals.fatG);
      if (!best || off < best.off) best = { items, off };
      // O arredondamento e os limites das porções deixam uma diferença: a volta seguinte mira um pouco acima ou abaixo.
      pull.p *= between(goals.proteinG / p, 0.8, 1.25);
      pull.c *= between(goals.carbsG / c, 0.8, 1.25);
      pull.f *= between(goals.fatG / f, 0.8, 1.25);
    }
    return best!.items;
  };
  const days = [dayWith(0), dayWith(1)];
  const meals = wanted.map((kind, i): Meal => ({ id: newKey(), kind, ...MEAL_KINDS[kind], options: days.map((d) => ({ id: newKey(), items: d[i]! })) }));
  return { meals: meals.sort(byTime), changes };
}

/** Sem nada dentro ainda: quem não tem plano monta a dieta do zero, nas refeições da rotina dela. */
export const blankOption = (): Option => ({ id: newKey(), items: [] });
export const blankDiet = (routine: Planned[]): Diet => ({ meals: sortMeals(routine.map((m) => ({ id: newKey(), ...m, options: [blankOption()] }))), changes: [] });
/** As opções que a pessoa fez, com comida dentro. */
export const ownOptions = (meal: Meal) => meal.options.filter((o) => o.own && o.items.length > 0);
/** As opções novas e, no fim, as da pessoa, que têm lugar garantido. */
export const withOwn = (fresh: Option[], mine: Option[]): Option[] => [...fresh.slice(0, MAX_OPTIONS - mine.length), ...mine];
export const isBlank = (meal: Meal) => meal.options.every((o) => o.items.length === 0);

/** Mais uma opção pronta para a refeição, do tamanho das outras e diferente delas. `null` quando os modelos acabaram. */
export function anotherOption(meal: Meal, avoid: Avoid, changes: Change[]): Option | null {
  // Pelo nome que aparece: o mesmo prato com um complemento a mais não é outra opção.
  const have = new Set(meal.options.map((o) => optionText(o.items)));
  const size = meal.options[0] ? sumOf(meal.options[0].items) : null;
  const target = size && size[0] > 50 ? { p: size[1], c: size[2], f: size[3] } : null;
  for (const x of modelsFor(meal.kind, changes)) {
    const items = fill(meal.kind, x, withChanges(avoid, changes), target, changes.includes('barata'));
    if (items.length > 1 && !have.has(optionText(items))) return { id: newKey(), items };
  }
  return null;
}

// ---------- Mostrar ----------

const DRESSING = new Set(['azeite', 'cafe', 'oleo-de-soja', 'manteiga']);
/** "Arroz branco, feijão-carioca, frango grelhado e brócolis". */
export function optionText(items: Item[]): string {
  const main = items.filter((i) => !DRESSING.has(i.food));
  const names = (main.length ? main : items).slice(0, 4).map(nameOf);
  const all = names.map((n, i) => (i === 0 ? n : n[0]!.toLowerCase() + n.slice(1)));
  return all.length > 1 ? `${all.slice(0, -1).join(', ')} e ${all.at(-1)}` : (all[0] ?? 'Sem alimentos');
}

/** Os alimentos que cabem na colagem, do maior para o menor, e uma bebida no fim. */
export const inCollage = (items: Item[], isCup: (f: Food) => boolean): Item[] => {
  const foods = [...items].sort((a, b) => b.grams - a.grams);
  const cup = foods.find((x) => isCup(foodOfItem(x)));
  return [...foods.filter((x) => !isCup(foodOfItem(x))).slice(0, cup ? 4 : 5), ...(cup ? [cup] : [])];
};

// ---------- O dia ----------

/** O que a pessoa comeu, com os valores de quando ela marcou: mudar a dieta depois não muda o passado. */
export type Eaten = { name: string; items: Item[]; v: Values; at: number; /** A opção escolhida. */ option?: string };
export type Day = { water: number; eaten: Record<string, Eaten> };
export const EMPTY_DAY: Day = { water: 0, eaten: {} };
export const MAX_WATER = 20_000;
export const eatenSum = (day: Day) => Object.values(day.eaten).reduce<Values>((all, e) => all.map((n, i) => n + e.v[i]!) as Values, [0, 0, 0, 0, 0]);

/** Põe uma refeição na altura do horário dela, sem mexer na ordem das outras. */
export function placed(meals: Meal[], meal: Meal): Meal[] {
  const rest = meals.filter((x) => x.id !== meal.id);
  const at = rest.findIndex((x) => x.time > meal.time);
  return at < 0 ? [...rest, meal] : [...rest.slice(0, at), meal, ...rest.slice(at)];
}

/**
 * As mesmas comidas com as porções refeitas, para o dia fechar na meta: é o que abre espaço para uma refeição a mais. Ficam como estão as
 * marcas, os alimentos que a pessoa cadastrou e o que já foi marcado nas opções. Cada opção `k` é um dia; quem tem menos repete a última.
 */
export function rebalanced(diet: Diet, goals: NonNullable<Goals>): Diet {
  const full = diet.meals.map((m) => m.options.filter((o) => o.items.length > 0));
  const done = new Map<string, Item[]>();
  for (let k = 0; k < Math.max(0, ...full.map((o) => o.length)); k++) {
    const day = full.flatMap((o) => o[k] ?? []);
    // O que não muda de tamanho já ocupa uma parte da meta.
    const had = sumOf([...full.flatMap((o) => (o[k] || !o.length ? [] : done.get(o.at(-1)!.id)!)), ...day.flatMap((o) => o.items.filter((i) => i.food === OWN))]);
    const left = { kcal: goals.kcal - had[0], proteinG: goals.proteinG - had[1], carbsG: goals.carbsG - had[2], fatG: goals.fatG - had[3] };
    const fit = fitDiet(day.map((o) => [o.items.filter((i) => i.food !== OWN)]), left);
    day.forEach((o, i) => {
      const next = [...fit[i]![0]!];
      done.set(o.id, o.items.map((item) => (item.food === OWN ? item : { ...item, ...next.shift()! })));
    });
  }
  return { ...diet, meals: diet.meals.map((m) => ({ ...m, options: m.options.map((o) => ({ ...o, items: done.get(o.id) ?? o.items })) })) };
}

export const without = (diet: Diet, meal: Meal): Diet => ({ ...diet, meals: diet.meals.filter((m) => m.id !== meal.id) });

/** Uma mudança feita em Minha rotina. A refeição que continua não perde as comidas; a que já existe com o mesmo nome só muda de hora. */
export function follow(diet: Diet, { from, to }: Move): Diet {
  const named = ({ kind, name }: Planned) => diet.meals.find((m) => m.kind === kind && m.name === name);
  const mine = from ? (diet.meals.find((m) => m.kind === from.kind && m.name === from.name && m.time === from.time) ?? named(from) ?? diet.meals.find((m) => sameMeal(m, from))) : to && named(to);
  if (!to) return mine ? { ...diet, meals: diet.meals.filter((m) => m !== mine) } : diet;
  if (!mine) return diet.meals.length >= MAX_MEALS ? diet : { ...diet, meals: placed(diet.meals, { id: newKey(), ...to, options: [blankOption()] }) };
  const next = { ...mine, kind: to.kind, name: to.name === from?.name ? mine.name : to.name, time: to.time };
  return { ...diet, meals: to.time === mine.time ? diet.meals.map((m) => (m === mine ? next : m)) : placed(diet.meals, next) };
}

/** O mesmo alimento, ainda que em outra quantidade. */
const sameFood = (a: Item, b: Item) => a.food === b.food && a.name === b.name;
/** Marca ou desmarca só um alimento da opção. O que mudou de quantidade entra no lugar do antigo. */
export function tick(eaten: Item[], option: Item[], item: Item): Item[] {
  const rest = eaten.filter((i) => !sameFood(i, item));
  return isTicked(eaten, item) ? rest : [...rest, ...option.filter((i) => sameFood(i, item))].slice(0, MAX_ITEMS);
}
/** Está no diário deste mesmo jeito. */
export const isTicked = (eaten: Item[], item: Item) => eaten.some((i) => JSON.stringify(i) === JSON.stringify(item));

export type Logged = { id: string; name: string; kcal: number; foods: { entry: string; at: number; item: Item }[] };
/** O que a pessoa comeu no dia, para ler de uma vez: por refeição, na ordem da dieta, e no fim o que foi fora dela. */
export function logOf(meals: Meal[], day: Day): Logged[] {
  const group = (id: string, name: string, entries: [string, Eaten][]): Logged => ({
    id, name, kcal: entries.reduce((sum, [, e]) => sum + e.v[0], 0), foods: entries.flatMap(([entry, e]) => e.items.map((item, at) => ({ entry, at, item }))),
  });
  const extras = Object.entries(day.eaten).filter(([id]) => !meals.some((x) => x.id === id)).sort((a, b) => a[1].at - b[1].at);
  // Um alimento solto não vira um grupo só dele.
  const loose = extras.filter(([, e]) => e.items.length === 1 && e.name === nameOf(e.items[0]!));
  return [
    ...meals.flatMap((x) => (day.eaten[x.id] ? [group(x.id, x.name, [[x.id, day.eaten[x.id]!]])] : [])),
    ...extras.filter((x) => !loose.includes(x)).map(([id, e]) => group(id, e.name, [[id, e]])),
    ...(loose.length ? [group('fora', 'Fora das refeições', loose)] : []),
  ].filter((g) => g.foods.length > 0);
}

/** O que a pessoa muda à mão. Encher uma opção vazia faz dela uma opção da pessoa. */
export function withOption(diet: Diet, mealId: string, optionId: string, change: (items: Item[]) => Item[]): Diet {
  return {
    ...diet,
    meals: diet.meals.map((m) => (m.id !== mealId ? m : { ...m, options: m.options.map((o) => (o.id !== optionId ? o : { ...o, ...(o.items.length === 0 && { own: true as const }), items: change(o.items).slice(0, MAX_ITEMS) })) })),
  };
}

export const withoutOption = (diet: Diet, mealId: string, optionId: string): Diet => ({
  ...diet, meals: diet.meals.map((m) => (m.id !== mealId ? m : { ...m, options: m.options.filter((o) => o.id !== optionId) })),
});

export const sortMeals = (meals: Meal[]) => [...meals].sort(byTime);

/** A dieta nova contra a antiga: o que muda em cada refeição, para a pessoa ver antes de aceitar. */
export function difference(before: Diet, after: Diet): { meal: string; was: Item | null; now: Item }[] {
  return after.meals.flatMap((meal) => {
    const old = before.meals.find((x) => x.kind === meal.kind);
    const had = old?.options[0]?.items ?? [];
    const items = meal.options[0]?.items ?? [];
    const gone = had.filter((i) => !items.some((j) => j.food === i.food));
    return items.filter((i) => !had.some((j) => j.food === i.food)).map((now) => {
      const group = foodOfItem(now).group;
      const at = gone.findIndex((i) => foodOfItem(i).group === group);
      return { meal: meal.name, was: at >= 0 ? gone.splice(at, 1)[0]! : null, now };
    });
  });
}

// ---------- Mudar a dieta ----------

/**
 * A dieta de novo, com o que a pessoa pediu. As refeições dela ficam: mesmo nome, mesmo horário e o mesmo lugar no diário. Só as comidas
 * mudam, menos as opções que ela fez, e uma refeição sai (ou volta) quando ela pede menos refeições (ou desiste disso). `usual`: as refeições do cadastro.
 */
export function rebuild(diet: Diet, usual: MealKind[], goals: Goals, avoid: Avoid, changes: Change[]): Diet {
  const [had, wants] = [diet.changes.includes('menos'), changes.includes('menos')];
  const now = diet.meals.map((x) => x.kind);
  const kinds = [...new Set((had && !wants) || now.length === 0 ? [...now, ...usual] : now)];
  // Quem já tirou uma refeição não perde outra a cada mudança.
  const built = buildDiet(kinds, goals, avoid, had ? changes.filter((c) => c !== 'menos') : changes, [], diet.meals.filter((m) => ownOptions(m).length).map((m) => m.kind));
  const used = new Set<string>();
  const meals = built.meals.map((meal) => {
    const old = diet.meals.find((x) => x.kind === meal.kind);
    if (!old) return meal;
    used.add(old.id);
    return { ...meal, id: old.id, name: old.name, time: old.time, options: withOwn(meal.options, ownOptions(old)) };
  });
  // Duas refeições do mesmo tipo: a segunda fica como está.
  const twins = diet.meals.filter((x) => !used.has(x.id) && meals.some((y) => y.kind === x.kind));
  // A ordem que a pessoa deu fica. Só o que é novo entra pela hora.
  const all = [...meals, ...twins];
  const kept = diet.meals.flatMap((x) => all.find((y) => y.id === x.id) ?? []);
  return { meals: all.filter((x) => !kept.includes(x)).reduce(placed, kept).slice(0, MAX_MEALS), changes, ...(diet.wishes && { wishes: diet.wishes }) };
}

/** "no almoço", "na ceia" ou, em uma refeição com outro nome, "em Marmita". */
export const inMeal = (meal: Meal) => (meal.name === MEAL_KINDS[meal.kind].name ? `${meal.kind === 'ceia' ? 'na' : 'no'} ${meal.name.toLowerCase()}` : `em ${meal.name}`);
type Clock = { getHours(): number; getMinutes(): number };
const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const minuteOf = (now: Clock) => now.getHours() * 60 + now.getMinutes();
/** A refeição da vez: das que ainda não foram comidas, a de horário mais perto de agora. Em outro dia (`now` é `null`), a primeira que falta. */
export function nextMeal(meals: Meal[], day: Day, now: Clock | null): Meal | undefined {
  const left = meals.filter((x) => !day.eaten[x.id]);
  if (!now) return left[0];
  const far = (x: Meal) => Math.abs(minutesOf(x.time) - minuteOf(now));
  return left.reduce<Meal | undefined>((best, x) => (best && far(best) < far(x) ? best : x), undefined);
}

/** "o almoço", "a ceia" ou, em uma refeição com outro nome, "Marmita". */
export const theMeal = (meal: Planned) => (meal.name === MEAL_KINDS[meal.kind].name || PRESETS.some((p) => p.name === meal.name) ? `${meal.kind === 'ceia' ? 'a' : 'o'} ${meal.name.toLowerCase()}` : meal.name);
/** Uma refeição está na hora de meia hora antes a uma hora e meia depois do horário dela. */
const SOON = 30;
const LATE = 90;
/** Antes disso ainda é madrugada: ninguém ouve "bom dia". */
const DAWN = 5 * 60;

/** Quanto a pessoa passou da meta de calorias, de dez em dez; 0 se não passou. Uma folga de 3% não conta: porção nenhuma é exata. */
export const overBy = (day: Day, goals: Goals) => {
  const over = goals ? eatenSum(day)[0] - goals.kcal : 0;
  return goals && over > goals.kcal * 0.03 ? Math.round(over / 10) * 10 : 0;
};

/** O que o Leon diz em cima dos círculos, sobre a refeição da vez. `now` é `null` em outro dia. Curto, para caber ao lado dele. */
export function leonSays(meals: Meal[], day: Day, goals: Goals, waterGoal: number | null, now: Clock | null): string {
  const over = overBy(day, goals);
  if (over) return `passou ${formatNumber(over)} kcal da meta`;
  if (!now) return Object.keys(day.eaten).length ? 'olha como foi esse dia!' : 'nada anotado nesse dia';
  if (meals.every(isBlank)) return 'quer que eu monte?';
  const at = minuteOf(now);
  const next = nextMeal(meals, day, now);
  if (!next) {
    const [, protein] = eatenSum(day);
    return goals && protein < goals.proteinG * 0.8 ? 'que tal mais proteína?' : 'fechou o dia!';
  }
  if (at >= 18 * 60 && waterGoal && day.water < waterGoal * 0.5) return 'e a água, hein?';
  const name = next.name.toLowerCase();
  const fresh = !meals.some((x) => day.eaten[x.id]);
  const hello = at < DAWN || at >= 18 * 60 ? 'boa noite!' : at < 12 * 60 ? 'bom dia!' : 'boa tarde!';
  const wait = minutesOf(next.time) - at;
  if (wait > SOON) return `${fresh ? hello : 'próximo:'} ${name} às ${next.time}`;
  if (wait < -LATE) return `e ${theMeal(next)}, comeu?`;
  if (!fresh) return `tá na hora: ${name}`;
  return next.kind === 'cafe' && next.name === MEAL_KINDS.cafe.name && at < 12 * 60 ? 'bom dia! bora tomar café?' : `${hello} bora? ${name}`;
}
