import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fitDiet, mostGrams, type Picked } from './fit.ts';
import { foodOf, sumOf } from './foods.ts';

const p = (foods: Record<string, number>): Picked[] => Object.entries(foods).map(([food, grams]) => ({ food, grams }));
const CAFE = [p({ 'cuscuz-de-milho': 200, 'ovo-mexido': 100, mucarela: 30, cafe: 50 }), p({ 'pao-frances': 75, 'ovo-cozido': 100, 'queijo-minas': 30, mamao: 200 })];
const ALMOCO = [p({ 'arroz-branco': 200, 'feijao-carioca': 120, 'frango-grelhado': 130, tomate: 80, azeite: 10 }), p({ macarrao: 200, 'carne-moida': 130, 'molho-de-tomate': 60, alface: 50, azeite: 10 })];
const LANCHE = [p({ 'pao-integral': 50, 'frango-desfiado': 60, requeijao: 20, banana: 65 })];
const JANTAR = [p({ 'arroz-branco': 180, 'feijao-carioca': 100, patinho: 120, brocolis: 80, azeite: 10, 'chocolate-ao-leite': 24 }), p({ batata: 250, tilapia: 150, 'cenoura-cozida': 75, azeite: 12 })];

test('as porções chegam perto da meta do dia, nas duas opções', () => {
  for (const goals of [{ kcal: 1700, proteinG: 115, carbsG: 190, fatG: 52 }, { kcal: 2100, proteinG: 130, carbsG: 250, fatG: 62 }, { kcal: 2450, proteinG: 145, carbsG: 300, fatG: 70 }]) {
    const fit = fitDiet([CAFE, ALMOCO, LANCHE, JANTAR], goals);
    assert.deepEqual(fit.map((o) => o.length), [2, 2, 1, 2]);
    for (const k of [0, 1]) {
      const [kcal, protein] = sumOf(fit.flatMap((o) => o[k] ?? o.at(-1)!));
      assert.ok(Math.abs(kcal / goals.kcal - 1) < 0.1, `opção ${k + 1}: ${Math.round(kcal)} de ${goals.kcal}`);
      assert.ok(Math.abs(protein / goals.proteinG - 1) < 0.2, `opção ${k + 1}: ${Math.round(protein)} g de ${goals.proteinG} g de proteína`);
    }
    for (const item of fit.flat(2)) assert.ok(item.grams <= mostGrams(foodOf(item.food)!) * 1.35, `${item.food} ${item.grams}`);
    // O chocolate que ela pediu não vira uma barra.
    assert.equal(fit[3]![0]!.find((i) => i.food === 'chocolate-ao-leite')!.grams, 25);
  }
});

test('calorias, proteína, carboidrato e gordura fecham juntos, também em metas altas', () => {
  const room = { kinds: ['cafe', 'almoco', 'lanche', 'jantar'], ok: () => true };
  for (const [kcal, proteinG, carbsG, fatG] of [[1500, 110, 160, 47], [2100, 130, 250, 62], [2832, 156, 381, 74], [3200, 170, 440, 84]] as const) {
    const fit = fitDiet([CAFE, ALMOCO, LANCHE, JANTAR], { kcal, proteinG, carbsG, fatG }, room);
    for (const k of [0, 1]) {
      const sum = sumOf(fit.flatMap((o) => o[k] ?? o.at(-1)!));
      [kcal, proteinG, carbsG, fatG].forEach((n, i) => assert.ok(Math.abs(sum[i]! / n - 1) <= 0.06, `${kcal} kcal, opção ${k + 1}, número ${i}: ${Math.round(sum[i]!)} de ${n}`));
    }
    for (const item of fit.flat(2)) assert.ok(item.grams <= mostGrams(foodOf(item.food)!) * 1.35, `${item.food} ${item.grams}`);
  }
  // O que entra a mais respeita o que ela não come.
  const fit = fitDiet([CAFE, ALMOCO, LANCHE, JANTAR], { kcal: 3200, proteinG: 170, carbsG: 440, fatG: 84 }, { ...room, ok: (f) => f.group !== 'fruta' && f.id !== 'batata' });
  assert.ok(!fit.flat(2).some((i) => i.food === 'maca') && !fit[1]!.flat().some((i) => i.food === 'batata'));
});

test('sem metas, valem as quantidades da IA em medidas de cozinha', () => {
  const items = fitDiet([[p({ 'ovo-cozido': 90, 'arroz-branco': 153, inventado: 10 })]], null)[0]![0]!;
  assert.deepEqual(items.map((i) => [i.food, i.grams]), [['ovo-cozido', 100], ['arroz-branco', 150]]);
});
