/** O que a IA viu na foto do prato, pronto para a tela. Lógica pura, com testes em plate.test.ts. */
import { foodOf, snap, valuesFor, type Item } from './foods.ts';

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
