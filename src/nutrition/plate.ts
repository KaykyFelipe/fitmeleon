/** O que a IA viu na foto do prato, pronto para a tela. Lógica pura, com testes em plate.test.ts. */
import { allowed, foodOf, snap, valuesFor, type Avoid, type Food, type Item, type Tag } from './foods.ts';
import { FOODS } from './food-list.ts';

/** Um alimento da foto: quanto parece ter e de quanto a quanto pode ser. */
export type Seen = { item: Item; low: number; high: number };
/** O que a foto não mostra. `yes`: a pessoa disse que sim, e o alimento entra. */
export type Doubt = { ask: string; item: Item };
export type Plate = { foods: Seen[]; doubts: Doubt[]; note: string; sure: 'alta' | 'media' | 'baixa' };
export type PlateFail = 'plano' | 'limite' | 'sem-comida' | 'foto' | 'sem-rede' | 'ocupada' | 'erro';

const LATER = 'Não consegui analisar agora. Tente de novo daqui a pouco.';
export const PLATE_FAILS: Record<PlateFail, string> = {
  plano: 'A foto do prato faz parte do Fitmeleon Plus e do PRO.',
  limite: 'Você já usou todas as fotos deste mês.',
  'sem-comida': 'Não achei comida nesta foto. Tente mais perto e com mais luz.',
  foto: 'Não deu para abrir esta foto. Tire outra.',
  'sem-rede': 'Não deu para enviar a foto. Confira a internet.',
  ocupada: LATER, erro: LATER,
};
export const failOf = (said: unknown): PlateFail => (said === 'limite' || said === 'sem-comida' || said === 'foto' ? said : said === 'cheia' || said === 'fora-do-ar' ? 'ocupada' : 'erro');

const grams = (v: unknown) => (typeof v === 'number' && v > 0 ? v : null);
const made = (id: unknown, weight: number): Item | null => {
  const food = foodOf(String(id));
  if (!food) return null;
  // Em medida caseira quando ela bate com o peso visto; senão, o peso fica como a IA disse.
  const near = snap(food, weight);
  return { food: food.id, ...(Math.abs(near.grams - weight) <= weight * 0.04 ? near : { grams: Math.round(weight), unit: null }) };
};
/** O mesmo peso, em outro alimento: a IA acertou a quantidade e errou o nome. */
export const sameWeight = (item: Item, to: Food): Item => made(to.id, item.grams) ?? item;
const KIND: Tag[] = ['carne', 'porco', 'frango', 'peixe'];
/** Com o que a IA pode ter confundido: carne com carne, e o resto com o que é do mesmo grupo. Os comuns primeiro, e nada que já esteja no prato. */
export function lookalikes(item: Item, plate: Item[]): Food[] {
  const food = foodOf(item.food);
  if (!food) return [];
  const meat = (f: Food) => f.has?.some((t) => KIND.includes(t)) === true;
  const same = (f: Food) => KIND.some((t) => food.has?.includes(t) && f.has?.includes(t));
  const near = FOODS.filter((f) => f.group === food.group && meat(f) === meat(food) && !plate.some((p) => p.food === f.id)).sort((a, b) => Number(b.common ?? false) - Number(a.common ?? false));
  // Primeiro a mesma carne em outro corte; depois as outras, porque porco e boi também se confundem.
  return [...near.filter(same).slice(0, 10), ...near.filter((f) => !same(f)).slice(0, 8)];
}
const rows = (v: unknown) => (Array.isArray(v) ? (v as Record<string, unknown>[]) : []);

/** O que veio do banco. Alimento que esta versão do app não conhece fica de fora. */
export function toPlate(d: Record<string, unknown>): Plate {
  return {
    foods: rows(d.foods).flatMap((f): Seen[] => {
      const g = grams(f?.grams);
      const item = g && made(f.food, g);
      return item ? [{ item, low: Math.min(item.grams, grams(f.low) ?? item.grams), high: Math.max(item.grams, grams(f.high) ?? item.grams) }] : [];
    }),
    doubts: rows(d.doubts).flatMap((x): Doubt[] => {
      const g = grams(x?.grams);
      const item = g && made(x.food, g);
      return item && typeof x.ask === 'string' ? [{ ask: x.ask, item }] : [];
    }),
    note: typeof d.note === 'string' ? d.note : '',
    sure: d.sure === 'alta' || d.sure === 'baixa' ? d.sure : 'media',
  };
}

/** O que se come recheado, e como o Leon diz que viu. */
const HOLLOW: Record<string, string> = {
  'pao-frances': 'um pão francês', 'pao-de-forma': 'um pão de forma', 'pao-integral': 'um pão integral', 'pao-de-aveia': 'um pão de aveia', 'pao-de-milho': 'um pão de milho', 'pao-sem-gluten': 'um pão sem glúten',
  'pao-sovado': 'um pão sovado', 'pao-de-hamburguer': 'um pão de hambúrguer', 'pao-de-hot-dog': 'um pão de hot dog', bisnaguinha: 'uma bisnaguinha', 'pao-sirio': 'um pão sírio', wrap: 'um wrap',
  'tortilha-de-milho': 'uma tortilha', croissant: 'um croissant', tapioca: 'uma tapioca', crepioca: 'uma crepioca', panqueca: 'uma panqueca',
};
/** O recheio de um pão no Brasil, do mais comum ao menos, com o que costuma caber em um. */
const INSIDE: [food: string, grams: number][] = [
  ['mucarela', 30], ['presunto', 30], ['ovo-frito', 50], ['manteiga', 10], ['requeijao', 20], ['queijo-minas', 30], ['frango-desfiado', 50], ['mortadela', 30], ['carne-moida', 60], ['peito-de-peru-fatiado', 30], ['atum-em-lata', 40], ['pasta-de-amendoim', 15], ['tofu', 45],
];
const MOST_INSIDE = 8;
/** O que se põe dentro de um pão. Alface e tomate à vista não dizem que só há isso. */
const fills = (f: Food) => f.group === 'proteina' || f.group === 'laticinio' || f.group === 'gordura' || f.id === 'pasta-de-amendoim';

export type Inside = { /** "um pão francês". */ bread: string; options: Item[]; /** As perguntas da IA que esta já faz. */ covers: Doubt[] };
/** A IA viu o pão e não viu o recheio: em vez de anotar só o pão, o Leon pergunta. `null` quando não há o que perguntar. */
export function insideOf({ foods, doubts }: Plate, avoid: Avoid): Inside | null {
  const bread = foods.find((f) => HOLLOW[f.item.food]);
  if (!bread || foods.some((f) => f !== bread && fills(foodOf(f.item.food)!))) return null;
  // O que a IA desconfia vem primeiro, com a quantidade dela.
  const covers = doubts.filter((d) => fills(foodOf(d.item.food)!));
  const usual = INSIDE.flatMap(([id, weight]): Item[] => (covers.some((d) => d.item.food === id) ? [] : [{ food: id, ...snap(foodOf(id)!, weight) }]));
  const options = [...covers.map((d) => d.item).filter((x, i, all) => all.findIndex((y) => y.food === x.food) === i), ...usual].filter((i) => allowed(foodOf(i.food)!, avoid));
  return { bread: HOLLOW[bread.item.food]!, options: options.slice(0, MOST_INSIDE), covers };
}

/** Entre quantas e quantas calorias o prato pode ter. Os erros de cada alimento não acontecem todos para o mesmo lado: somam-se em quadrado. */
export function rangeOf(foods: Seen[], /** Calorias certas, por fora da foto. */ more = 0): [low: number, high: number] {
  const [mid, down, up] = foods.reduce(
    ([m, d, u], { item, low, high }) => {
      const per = foodOf(item.food)?.v;
      if (!per) return [m, d, u];
      const [now, a, b] = [item.grams, low, high].map((g) => valuesFor(per, g)[0]) as [number, number, number];
      return [m + now, d + (now - a) ** 2, u + (b - now) ** 2];
    },
    [0, 0, 0] as [number, number, number],
  );
  const round = (n: number) => Math.round(n / 10) * 10;
  return [round(more + Math.max(0, mid - Math.sqrt(down))), round(more + mid + Math.sqrt(up))];
}

/** Só os números do código, com 13 casas, como na tabela. O iPhone lê o código americano, de 12, com um zero na frente. */
export const barcodeOf = (raw: string): string | null => {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 14 ? digits.replace(/^0+(?=\d{13}$)/, '').padStart(13, '0') : null;
};
