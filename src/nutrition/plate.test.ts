import assert from 'node:assert/strict';
import { test } from 'node:test';

import { barcodeOf, failOf, rangeOf, toPlate } from './plate.ts';

test('a resposta da IA vira itens da tabela, e o que o app não conhece fica de fora', () => {
  const plate = toPlate({ foods: [{ food: 'arroz-branco', grams: 152, low: 120, high: 190 }, { food: 'do-futuro', grams: 80 }, { food: 'arroz-branco', grams: 139 }], doubts: [{ ask: 'Foi com azeite?', food: 'azeite', grams: 8 }], sure: 'alta', note: 'Confira o frango.' });
  assert.deepEqual(plate.foods.map((f) => [f.item.food, f.item.grams, f.low, f.high]), [['arroz-branco', 148, 120, 190], ['arroz-branco', 140, 140, 140]]);
  assert.equal(plate.doubts[0]!.item.food, 'azeite');
  assert.equal(plate.sure, 'alta');
  assert.deepEqual(toPlate({}), { foods: [], doubts: [], note: '', sure: 'media' });
});

test('a faixa do prato é menor que a soma das piores contas', () => {
  const food = (id: string, grams: number, low: number, high: number) => ({ item: { food: id, grams, unit: null }, low, high });
  const both = [food('arroz-branco', 150, 100, 200), food('feijao-carioca', 100, 70, 130)];
  const [low, high] = rangeOf(both);
  assert.ok(low < 268 && high > 268);
  assert.ok(high - low < rangeOf([both[0]!])[1] - rangeOf([both[0]!])[0] + rangeOf([both[1]!])[1] - rangeOf([both[1]!])[0]);
  assert.deepEqual(rangeOf([]), [0, 0]);
});

test('o código de barras fica com 13 números', () => {
  assert.equal(barcodeOf('7896004000855'), '7896004000855');
  assert.equal(barcodeOf('012345678905'), '0012345678905');
  assert.equal(barcodeOf('0012345678905'), '0012345678905');
  assert.equal(barcodeOf('96385074'), '0000096385074');
  assert.equal(barcodeOf('https://x.com'), null);
});

test('cada motivo do servidor vira um recado que a pessoa entende', () => {
  assert.equal(failOf('limite'), 'limite');
  assert.equal(failOf('fora-do-ar'), 'ocupada');
  assert.equal(failOf('sem-credito'), 'erro');
});
