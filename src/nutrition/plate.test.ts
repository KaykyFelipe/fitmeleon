import assert from 'node:assert/strict';
import { test } from 'node:test';

import { barcodeOf, failOf, insideOf, rangeOf, toPlate, lookalikes, sameWeight } from './plate.ts';
import { foodOf } from './foods.ts';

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

test('viu só o pão: pergunta o que tem dentro', () => {
  const see = (foods: string[], doubts: [string, string, number][] = []) => toPlate({ foods: foods.map((food) => ({ food, grams: 50 })), doubts: doubts.map(([ask, food, grams]) => ({ ask, food, grams })) });
  const none = new Set<never>();
  const alone = insideOf(see(['pao-frances']), none)!;
  assert.equal(alone.bread, 'um pão francês');
  assert.deepEqual(alone.options.slice(0, 3).map((i) => i.food), ['mucarela', 'presunto', 'ovo-frito']);
  assert.ok(alone.options.every((i) => i.grams > 0 && i.grams <= 60));
  // A salada e o café do lado não contam como recheio; o ovo que apareceu, sim.
  assert.ok(insideOf(see(['tapioca', 'alface', 'cafe']), none));
  assert.equal(insideOf(see(['pao-frances', 'ovo-mexido']), none), null);
  assert.equal(insideOf(see(['arroz-branco', 'frango-grelhado']), none), null);
  // O palpite da IA vem primeiro e não vira outra pergunta; o açúcar do café continua.
  const hint = insideOf(see(['pao-frances'], [['Tem requeijão?', 'requeijao', 25], ['O café tem açúcar?', 'acucar', 10]]), none)!;
  assert.deepEqual([hint.options[0]!.food, hint.covers.map((d) => d.ask)], ['requeijao', ['Tem requeijão?']]);
  // Quem não toma leite não vê queijo.
  const safe = insideOf(see(['pao-frances']), new Set(['leite', 'ovo'] as const))!;
  assert.ok(!safe.options.some((i) => ['mucarela', 'requeijao', 'manteiga', 'ovo-frito'].includes(i.food)));
});

test('a IA errou a carne: troca com o mesmo peso, e as parecidas aparecem primeiro', () => {
  const pork = { food: 'costela-de-porco', grams: 35, unit: null };
  const near = lookalikes(pork, [pork]).map((f) => f.id);
  assert.ok(near.slice(0, 6).includes('linguica'));
  assert.ok(near.includes('panceta') && near.includes('carne-bovina') && !near.includes('costela-de-porco') && !near.includes('ovo-frito'));
  const right = sameWeight(pork, foodOf('panceta')!);
  assert.deepEqual([right.food, right.grams], ['panceta', 35]);
  const beef = lookalikes({ food: 'alcatra', grams: 150, unit: null }, []).map((f) => f.id);
  assert.ok(beef.includes('linguica') && beef.includes('picanha'));
});
