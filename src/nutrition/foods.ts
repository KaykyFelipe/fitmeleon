/** Os alimentos: valores, medidas caseiras, busca e trocas com as mesmas calorias. Lógica pura, com testes em foods.test.ts. */
import { formatNumber } from '../lib/format.ts';
import { FOODS } from './food-list.ts';

/** kcal, proteína, carboidrato, gordura e fibra. Nos alimentos, por 100 g. */
export type Values = [number, number, number, number, number];
export type Group =
  | 'carbo' | 'pao' | 'feijao' | 'proteina' | 'laticinio' | 'fruta' | 'legume' | 'gordura' | 'castanha' | 'suplemento' | 'prato' | 'doce' | 'bebida' | 'molho' | 'lanche';
/** O que o alimento contém, para alergias, restrições e estilo de alimentação. `leiteSL`: leite sem lactose. */
export type Tag = 'carne' | 'porco' | 'frango' | 'peixe' | 'mar' | 'ovo' | 'leite' | 'leiteSL' | 'gluten' | 'soja' | 'amend' | 'cast' | 'mel';
export type Food = {
  id: string;
  name: string;
  group: Group;
  v: Values;
  /** Quantas unidades da primeira medida formam a porção comum. */
  n: number;
  /** Medidas caseiras, com as gramas de uma. */
  units: [string, number][];
  /** Desenho, em art.ts. */
  art: string;
  common?: boolean;
  has?: Tag[];
  /** Outros nomes, para a busca. */
  also?: string;
  from: 'taco' | 'usda' | 'marcas' | 'receita';
  brands?: [name: string, ...Values][];
  /** Medidas das marcas que não seguem as do alimento, pelo rótulo: `n` e `units` de cada uma. */
  own?: Record<string, [n: number, units: [string, number][]]>;
};

/** Um alimento em uma refeição. `unit` é a medida escolhida; `null`, em gramas. */
export type Item = {
  food: string;
  grams: number;
  unit: number | null;
  brand?: string;
  /** Valores do rótulo, quando a marca foi escolhida ou o alimento foi cadastrado pela pessoa. */
  v?: Values;
  /** Só no alimento cadastrado pela pessoa. */
  name?: string;
};
/** Alimento que a pessoa cadastrou: não está na tabela. */
export const OWN = 'own';

const BY_ID = new Map(FOODS.map((f) => [f.id, f]));
export const foodOf = (id: string): Food | undefined => BY_ID.get(id);
const NOTHING: Food = { id: OWN, name: 'Alimento', group: 'prato', v: [0, 0, 0, 0, 0], n: 1, units: [['porc', 100]], art: 'prato', from: 'marcas' };
/** O alimento de um item, também o cadastrado pela pessoa ou o que saiu da tabela em uma versão nova. */
export function foodOfItem(item: Item): Food {
  const food = foodOf(item.food) ?? { ...NOTHING, name: item.name ?? NOTHING.name };
  const own = item.brand === undefined ? undefined : food.own?.[item.brand];
  return item.v || own ? { ...food, ...(item.v && { v: item.v }), ...(own && { n: own[0], units: own[1] }) } : food;
}
export const nameOf = (item: Item) => item.name ?? foodOf(item.food)?.name ?? NOTHING.name;

// ---------- Valores ----------

export const ZERO: Values = [0, 0, 0, 0, 0];
export const plus = (a: Values, b: Values): Values => [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3], a[4] + b[4]];
export const valuesFor = (per100: Values, grams: number) => per100.map((n) => (n * grams) / 100) as Values;
export const valuesOf = (item: Item) => valuesFor(foodOfItem(item).v, item.grams);
export const sumOf = (items: Item[]) => items.reduce((all, i) => plus(all, valuesOf(i)), ZERO);

// ---------- Medidas ----------

/** Uma, várias e de quanto em quanto dá para mudar. */
const UNITS: Record<string, [one: string, many: string, step: number]> = {
  cserv: ['colher de servir', 'colheres de servir', 0.5], csopa: ['colher de sopa', 'colheres de sopa', 0.5], ccha: ['colher de chá', 'colheres de chá', 0.5], escum: ['escumadeira', 'escumadeiras', 0.5],
  xic: ['xícara', 'xícaras', 0.5], peg: ['pegador', 'pegadores', 0.5], prato: ['prato', 'pratos', 0.5], un: ['unidade', 'unidades', 0.5], fatia: ['fatia', 'fatias', 0.5], fatiaf: ['fatia fina', 'fatias finas', 0.5], rod: ['rodela', 'rodelas', 1],
  ped: ['pedaço', 'pedaços', 0.5], porc: ['porção', 'porções', 0.5], concha: ['concha', 'conchas', 0.5], lata: ['lata', 'latas', 0.5], pct: ['pacote', 'pacotes', 0.5], file: ['filé', 'filés', 0.5], bife: ['bife', 'bifes', 0.5],
  posta: ['posta', 'postas', 0.5], copo: ['copo', 'copos', 0.5], pote: ['pote', 'potes', 0.5], tig: ['tigela', 'tigelas', 0.5], gar: ['garrafa', 'garrafas', 0.5], taca: ['taça', 'taças', 0.5], dose: ['dose', 'doses', 0.5],
  quad: ['quadradinho', 'quadradinhos', 1], latao: ['latão', 'latões', 0.5], long: ['long neck', 'long necks', 0.5],
  bola: ['bola', 'bolas', 0.5], med: ['medida', 'medidas', 0.5], esp: ['espiga', 'espigas', 0.5], espet: ['espeto', 'espetos', 0.5], punh: ['punhado', 'punhados', 0.5], folha: ['folha', 'folhas', 1], ramo: ['ramo', 'ramos', 1], barr: ['barra', 'barras', 0.5],
};
export const unitName = (key: string, count = 1) => (UNITS[key] ?? UNITS.porc!)[count > 1 ? 1 : 0];
export const unitStep = (key: string) => (UNITS[key] ?? UNITS.porc!)[2];

/** Bebida se mede em ml. */
const POURED = new Set(['leite', 'leitev', 'iogm', 'achoc', 'iso', 'sucol', 'sucou', 'agua', 'refri', 'refrig', 'vinhot', 'vinhob', 'cha', 'cerveja', 'cana', 'cafe']);
export const isDrink = (f: Food) => POURED.has(f.art) && f.group !== 'fruta';
export const weightUnit = (f: Food) => (isDrink(f) ? 'ml' : 'g');

const HALF: Record<string, string> = { '0.5': '½' };
export function countText(count: number): string {
  const whole = Math.floor(count);
  if (count - whole === 0.5) return whole === 0 ? HALF['0.5']! : `${whole}½`;
  return formatNumber(count, 1);
}
/** "2 fatias", "1½ concha" ou "120 g". */
export function amountText(item: Item): string {
  const food = foodOfItem(item);
  const unit = item.unit === null ? undefined : food.units[item.unit];
  if (!unit) return `${formatNumber(item.grams, 0)} ${weightUnit(food)}`;
  const count = Math.round((item.grams / unit[1]) * 10) / 10;
  return `${countText(count)} ${unitName(unit[0], count)}`;
}
/** Com o peso junto: "2 fatias · 50 g". */
export const fullAmount = (item: Item) => (item.unit === null ? amountText(item) : `${amountText(item)} · ${formatNumber(item.grams, 0)} ${weightUnit(foodOfItem(item))}`);

export const usualGrams = (f: Food) => f.n * f.units[0]![1];
export const usualItem = (f: Food): Item => ({ food: f.id, grams: usualGrams(f), unit: 0 });

/** Perto o bastante de uma medida caseira, usa a medida; se não, gramas, e de cinco em cinco quando são muitas. */
const CLOSE = 0.06;
export function snap(f: Food, grams: number): { grams: number; unit: number | null } {
  for (const [i, [key, weight]] of f.units.entries()) {
    const step = unitStep(key);
    const count = Math.max(step, Math.round(grams / weight / step) * step);
    if (count <= 8 && Math.abs(count * weight - grams) <= grams * CLOSE) return { grams: count * weight, unit: i };
  }
  return { grams: grams < 40 ? Math.max(1, Math.round(grams)) : Math.round(grams / 5) * 5, unit: null };
}

/**
 * Um item salvo antes de o peso de uma medida mudar: as gramas são o que vale, e a medida se acerta a elas. Os 15 g de muçarela que eram
 * "1 fatia" viram "1 fatia fina", agora que a fatia tem 30 g.
 */
export function settled(item: Item): Item {
  if (!foodOf(item.food) || item.unit === null) return item;
  const { units } = foodOfItem(item);
  const times = (i: number, step: number) => {
    const n = item.grams / (units[i]?.[1] ?? 0) / step;
    return Number.isFinite(n) && n > 0.9 && Math.abs(n - Math.round(n)) < 0.02;
  };
  if (times(item.unit, 1)) return item;
  const thin = units.findIndex(([key], i) => key === 'fatiaf' && times(i, 1));
  if (thin >= 0) return { ...item, unit: thin };
  if (units[item.unit] && times(item.unit, unitStep(units[item.unit]![0]))) return item;
  const other = units.findIndex((_, i) => times(i, 1));
  return { ...item, unit: other >= 0 ? other : null };
}

// ---------- O que a pessoa não come ----------

const RESTRICTED: Record<string, Tag[]> = {
  carne_vermelha: ['carne'], porco: ['porco'], frango: ['frango'], peixe: ['peixe'], frutos_do_mar: ['mar'], ovos: ['ovo'], laticinios: ['leite', 'leiteSL'], gluten: ['gluten'], soja: ['soja'], oleaginosas: ['cast', 'amend'],
};
const ALLERGIC: Record<string, Tag[]> = { lactose: ['leite'], gluten: ['gluten'], amendoim: ['amend'], castanhas: ['cast'], ovo: ['ovo'], soja: ['soja'], frutos_do_mar: ['mar'] };
const STYLE: Record<string, Tag[]> = {
  vegetariana: ['carne', 'porco', 'frango', 'peixe', 'mar'], vegana: ['carne', 'porco', 'frango', 'peixe', 'mar', 'ovo', 'leite', 'leiteSL', 'mel'], pescetariana: ['carne', 'porco', 'frango'],
};
export type Avoid = ReadonlySet<Tag>;
export const avoidOf = (style: string, restrictions: string[], allergies: string[], more: Tag[] = []): Avoid =>
  new Set([...(STYLE[style] ?? []), ...restrictions.flatMap((r) => RESTRICTED[r] ?? []), ...allergies.flatMap((a) => ALLERGIC[a] ?? []), ...more]);
export const allowed = (f: Food, avoid: Avoid) => !f.has?.some((t) => avoid.has(t));
const TAG_NAMES: Record<Tag, string> = {
  carne: 'carne', porco: 'porco', frango: 'frango', peixe: 'peixe', mar: 'frutos do mar', ovo: 'ovo', leite: 'leite', leiteSL: 'leite', gluten: 'glúten', soja: 'soja', amend: 'amendoim', cast: 'castanhas', mel: 'mel',
};
/** "Contém leite e soja", só com o que a pessoa evita. */
export function warningOf(f: Food, avoid: Avoid): string | null {
  const names = [...new Set((f.has ?? []).filter((t) => avoid.has(t)).map((t) => TAG_NAMES[t]))];
  return names.length ? `Contém ${names.length > 1 ? `${names.slice(0, -1).join(', ')} e ` : ''}${names.at(-1)}` : null;
}

// ---------- Busca ----------

/** "M&M's" vira "mms": quem busca escreve "m&m", "mm" ou "mms". */
export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f&'’]/g, '').toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim();

export const FILTERS = [
  { id: 'tudo', label: 'Tudo', groups: null },
  { id: 'carbo', label: 'Carboidratos', groups: ['carbo', 'pao', 'feijao'] },
  { id: 'proteina', label: 'Proteínas', groups: ['proteina', 'feijao', 'suplemento'] },
  { id: 'laticinio', label: 'Laticínios', groups: ['laticinio'] },
  { id: 'fruta', label: 'Frutas', groups: ['fruta'] },
  { id: 'legume', label: 'Legumes e verduras', groups: ['legume'] },
  { id: 'gordura', label: 'Gorduras', groups: ['gordura', 'castanha'] },
  { id: 'prato', label: 'Pratos', groups: ['prato', 'molho', 'lanche'] },
  { id: 'bebida', label: 'Bebidas', groups: ['bebida'] },
  { id: 'doce', label: 'Doces', groups: ['doce'] },
] as const satisfies readonly { id: string; label: string; groups: readonly Group[] | null }[];
export type FilterId = (typeof FILTERS)[number]['id'];

type Indexed = { food: Food; name: string; words: string[]; also: string; brands: string[] };
let index: Indexed[] | undefined;
const indexed = () =>
  (index ??= FOODS.map((food) => {
    const name = plain(food.name);
    const brands = (food.brands ?? []).map(([b]) => plain(b));
    // "Ninho" é outro nome do leite em pó e também marca dele: vale a marca, que traz a embalagem e os valores dela.
    const also = plain(food.also ?? '').split(' ').filter((w) => !brands.includes(w)).join(' ');
    return { food, name, words: name.split(' '), also, brands };
  }));

/** Duas letras já bastam quando não são começo de palavra: "mm", "i9", "88". */
const SHORT = /^([^aeiou]{2}|[a-z]\d)$/;

export type Hit = { food: Food; brand?: string };
/** Sem texto, os mais comuns. O texto acha pelo nome, por outro nome do alimento e pela marca, sozinha ou junto. */
export function searchFoods(text: string, filter: FilterId = 'tudo'): Hit[] {
  const groups: readonly Group[] | null = FILTERS.find((f) => f.id === filter)!.groups;
  const list = indexed().filter((x) => !groups || groups.includes(x.food.group));
  const wanted = plain(text);
  if (!wanted) return list.filter((x) => groups || x.food.common).map((x) => ({ food: x.food })).sort((a, b) => Number(b.food.common ?? false) - Number(a.food.common ?? false));
  const parts = wanted.split(' ').filter((p) => p.length > 1 || wanted.length === 1);
  const found: (Hit & { points: number })[] = [];
  for (const x of list) {
    let points = 0;
    let rest = parts;
    let brand: string | undefined;
    if (x.name === wanted) points = 100;
    else if (x.name.startsWith(wanted)) points = 80;
    else {
      const at = x.brands.findIndex((b) => parts.some((p) => (p.length > 2 || SHORT.test(p)) && b.split(' ').some((w) => w.startsWith(p))));
      const own = parts.filter((p) => x.words.some((w) => w.startsWith(p)) || x.also.split(' ').some((w) => w.startsWith(p)));
      if (own.length < parts.length && at >= 0) {
        rest = parts.filter((p) => !x.brands[at]!.split(' ').some((w) => w.startsWith(p)));
        brand = x.food.brands![at]![0];
      }
      if (!rest.every((p) => own.includes(p))) continue;
      points = parts.every((p) => x.words.some((w) => w.startsWith(p))) ? 60 : brand ? 45 : 40;
    }
    found.push({ food: x.food, ...(brand && { brand }), points: points + (x.food.common ? 12 : 0) - x.words.length });
  }
  // Uma letra errada no fim não pode esconder a lista toda.
  if (!found.length && wanted.length > 3) return searchFoods(wanted.slice(0, -1), filter);
  return found.sort((a, b) => b.points - a.points).map(({ points: _, ...hit }) => hit);
}

/** O item de um alimento com a marca escolhida. A porção comum vira a porção comum da marca; outra quantidade continua com as mesmas gramas. */
export function withBrand(item: Item, food: Food, brand: string | null): Item {
  const { brand: _, v: __, ...rest } = item;
  const found = food.brands?.find(([b]) => b === brand);
  const made: Item = found ? { ...rest, brand: found[0], v: found.slice(1) as Values } : rest;
  const [from, to] = [foodOfItem(item), foodOfItem(made)];
  if (from.units === to.units || item.unit === null) return made;
  if (item.unit === 0 && Math.abs(item.grams - usualGrams(from)) < 0.1) return { ...made, grams: usualGrams(to), unit: 0 };
  const same = to.units.findIndex(([key, weight]) => key === from.units[item.unit!]?.[0] && weight === from.units[item.unit!]?.[1]);
  if (same >= 0) return { ...made, unit: same };
  const near = snap(to, item.grams);
  return { ...made, unit: near.grams === item.grams ? near.unit : null };
}

// ---------- Trocas ----------

/** Quem pode entrar no lugar de quem. */
const SWAPS: Partial<Record<Group, Group[]>> = { carbo: ['carbo'], pao: ['pao', 'carbo'], gordura: ['gordura', 'castanha'], castanha: ['castanha', 'gordura'], suplemento: ['suplemento'], molho: ['molho'], lanche: ['lanche'], doce: ['doce', 'fruta'] };
/** Entram em uma receita, e não sozinhos no prato. */
const INGREDIENTS = new Set([
  'farinha-de-mandioca', 'farinha-de-milho', 'farinha-de-trigo', 'farinha-de-aveia', 'farinha-de-rosca', 'fuba', 'amido-de-milho', 'polvilho', 'extrato-de-tomate', 'maltodextrina', 'colageno', 'gema-de-ovo', 'farelo-de-trigo', 'leite-em-po',
  'leite-em-po-desnatado', 'creme-de-leite', 'cacau-em-po', 'chantilly', 'torresmo', 'trigo-para-quibe', 'lasanha-massa', 'cheiro-verde', 'alho', 'pele-de-frango',
]);

/** Dentro do mesmo grupo, ovo se troca por ovo, queijo por queijo e bebida com álcool só por outra com álcool. */
const KINDS: Record<string, string[]> = {
  ovo: ['ovo', 'mexido', 'omelete', 'ovofrito', 'clara'], frio: ['presunto', 'mortadela', 'salame', 'salsicha', 'ling', 'bacon'], queijo: ['muz', 'qprato', 'qminas', 'coalho', 'ralado', 'cottage', 'qazul', 'cheddar'], creme: ['requeijao'],
  iogurte: ['iog', 'iogmp'], leite: ['leite', 'leitev', 'iogm'], alcool: ['cerveja', 'vinhot', 'vinhob'],
};
const ALCOHOL = new Set(['cerveja', 'vinho-tinto', 'vinho-branco', 'cachaca', 'destilado']);
const kindOf = (f: Food) => Object.keys(KINDS).find((k) => KINDS[k]!.includes(f.art));

export type Swap = { item: Item; kcal: number };
const shares = (v: Values) => {
  const all = Math.max(1, v[1] * 4 + v[2] * 4 + v[3] * 9);
  return [(v[1] * 4) / all, (v[2] * 4) / all, (v[3] * 9) / all] as const;
};

/** O que dá para comer no lugar, com as mesmas calorias, do mais parecido ao mais diferente. */
export function swapsFor(item: Item, avoid: Avoid): Swap[] {
  const from = foodOfItem(item);
  const kcal = valuesOf(item)[0];
  if (item.food === OWN || kcal < 1) return [];
  const groups = SWAPS[from.group] ?? [from.group];
  const mine = shares(from.v);
  const list: (Swap & { far: number })[] = [];
  for (const food of FOODS) {
    if (food.id === from.id || !groups.includes(food.group) || INGREDIENTS.has(food.id) || food.v[0] < 1 || isDrink(food) !== isDrink(from) || ALCOHOL.has(food.id) !== ALCOHOL.has(from.id) || !allowed(food, avoid)) continue;
    const grams = (kcal / food.v[0]) * 100;
    // Uma porção que ninguém serviria não é troca.
    const size = grams / usualGrams(food);
    if (size > 3 || size < 0.2 || grams > 700) continue;
    const portion = snap(food, grams);
    const theirs = shares(food.v);
    const macros = Math.abs(mine[0] - theirs[0]) + Math.abs(mine[1] - theirs[1]) + Math.abs(mine[2] - theirs[2]);
    const far = macros + (food.common ? 0 : 0.35) + (food.group === from.group ? 0 : 0.4) + (kindOf(food) === kindOf(from) ? 0 : 0.35) + Math.abs(Math.log(size)) * 0.12;
    const made: Item = { food: food.id, ...portion };
    list.push({ item: made, kcal: valuesOf(made)[0], far });
  }
  return list.sort((a, b) => a.far - b.far).map(({ far: _, ...s }) => s);
}

/** As opções rápidas: as mais parecidas, sem repetir o mesmo tipo de comida. */
export function quickSwaps(all: Swap[], count = 4): Swap[] {
  const kinds = new Set<string>();
  const picked = all.filter(({ item }) => {
    const { art } = foodOf(item.food)!;
    if (kinds.has(art)) return false;
    kinds.add(art);
    return true;
  });
  return [...picked, ...all.filter((s) => !picked.includes(s))].slice(0, count);
}
