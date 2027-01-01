import type { MealKind } from './diet.ts';
import type { Said } from './talk-store.ts';

/** Com os dados de exemplo ligados, no desenvolvimento: as comidas do vídeo aprovado, sem gastar com a IA. */
type Foods = Record<string, number>;
const LIGHT: [Foods, Foods] = [{ 'pao-integral': 75, 'frango-desfiado': 60, requeijao: 30, 'suco-de-laranja': 200 }, { 'iogurte-natural': 170, 'aveia': 30, 'castanha-de-caju': 15 }];
const DAY: Partial<Record<MealKind, [Foods, Foods]>> = {
  cafe: [{ 'cuscuz-de-milho': 220, 'ovo-mexido': 150, mucarela: 30, cafe: 50 }, { 'pao-frances': 100, 'ovo-cozido': 100, 'queijo-minas': 30, 'leite-integral': 200 }],
  almoco: [{ 'arroz-branco': 250, 'feijao-carioca': 150, 'frango-grelhado': 120, tomate: 60, alface: 25, azeite: 12 }, { macarrao: 240, 'carne-moida': 130, 'molho-de-tomate': 60, alface: 50, azeite: 12 }],
  jantar: [{ 'arroz-branco': 220, 'feijao-carioca': 150, patinho: 100, brocolis: 80, 'cenoura-cozida': 75, azeite: 6 }, { 'pao-sirio': 100, 'frango-desfiado': 120, tomate: 80, alface: 50, 'queijo-minas': 30 }],
};
const list = (foods: Foods) => Object.entries(foods).map(([food, grams]) => ({ food, grams }));

export function demoSaid(order: string): Said {
  const { mode, meals, fruit, sweet } = JSON.parse(order) as { mode: string; fruit: string; sweet: string; meals: { kind: MealKind; time: string; now?: { food: string; grams: number }[][] }[] };
  if (mode === 'mudar') {
    const at = Math.max(0, meals.findIndex((m) => m.kind === 'jantar'));
    const options = (meals[at]!.now ?? []).map((o, k) => (k ? o : o.map((i) => (i.food.startsWith('feijao') ? { food: 'batata', grams: 210 } : i))));
    return { meals: [{ meal: `m${at + 1}`, kind: meals[at]!.kind, time: '', options }], gone: [], never: [], note: 'troquei!' };
  }
  return {
    meals: meals.map((m, i) => ({
      meal: `m${i + 1}`, kind: m.kind, time: '',
      options: (DAY[m.kind] ?? LIGHT).map((foods) => list({ ...foods, ...(m.kind === 'almoco' && fruit === 'almoco' && { manga: 150 }), ...(m.kind === sweet && { 'chocolate-ao-leite': 24 }) })),
    })),
    gone: [], never: [], note: 'prontinho! do seu jeito',
  };
}
