import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { FOODS } from './food-list.ts';
import { allowed, amountText, avoidOf, foodOf, fullAmount, nameOf, OWN, quickSwaps, searchFoods, snap, sumOf, swapsFor, unitName, usualItem, valuesOf, warningOf, withBrand } from './foods.ts';
import { ALLERGIES, DIET_STYLES, RESTRICTIONS } from '../onboarding/options.ts';

const food = (id: string) => {
  const f = foodOf(id);
  assert.ok(f, id);
  return f;
};

test('a tabela não tem alimento repetido, sem medida ou com número impossível', () => {
  assert.equal(new Set(FOODS.map((f) => f.id)).size, FOODS.length);
  assert.ok(FOODS.length >= 500);
  for (const f of FOODS) {
    assert.ok(f.units.length && f.units.every(([key, g]) => g > 0 && (key === 'porc' || unitName(key) !== 'porção')), f.name);
    assert.ok(f.v[0] >= 0 && f.v[0] <= 900 && f.v[1] + f.v[2] + f.v[3] <= 101, f.name);
  }
});

test('todo alimento tem desenho', () => {
  const art = readFileSync(new URL('./art.ts', import.meta.url), 'utf8');
  for (const f of FOODS) assert.ok(art.includes(`'${f.art}':`), `${f.name}: ${f.art}`);
});

test('os nomes são simples, e cada pão, leite ou whey aparece uma vez, com as marcas dentro', () => {
  for (const f of FOODS) assert.ok(!/cozid[oa] sem|cru\b|refogad[oa] com|, /.test(f.name), f.name);
  assert.equal(FOODS.filter((f) => f.name === 'Pão de forma').length, 1);
  assert.ok(food('pao-de-forma').brands!.length >= 6);
  assert.equal(new Set(food('whey-protein').brands!.map(([b]) => b)).size, food('whey-protein').brands!.length);
});

test('os códigos de barras apontam para alimentos da tabela', () => {
  const codes = JSON.parse(readFileSync(new URL('./barcodes.json', import.meta.url), 'utf8')) as Record<string, [string, string, ...number[]]>;
  assert.ok(Object.keys(codes).length > 5000);
  for (const [code, [id, , ...v]] of Object.entries(codes)) {
    assert.match(code, /^\d{13}$/);
    assert.ok(foodOf(id), id);
    assert.equal(v.length, 5);
  }
});

test('os valores seguem a quantidade', () => {
  const [kcal, p] = valuesOf({ food: 'arroz-branco', grams: 200, unit: null });
  assert.equal(kcal, 256);
  assert.equal(p, 5);
  assert.equal(Math.round(sumOf([usualItem(food('banana')), usualItem(food('aveia'))])[0]), 182);
});

test('a quantidade aparece na medida da casa ou em gramas, e bebida em ml', () => {
  assert.equal(amountText({ food: 'pao-de-forma', grams: 50, unit: 0 }), '2 fatias');
  assert.equal(fullAmount({ food: 'feijao-carioca', grams: 150, unit: 0 }), '1½ conchas · 150 g');
  assert.equal(amountText({ food: 'frango-grelhado', grams: 95, unit: null }), '95 g');
  assert.equal(fullAmount(usualItem(food('leite-integral'))), '1 copo · 200 ml');
  assert.equal(snap(food('arroz-branco'), 149).unit, 0);
  assert.deepEqual(snap(food('frango-grelhado'), 77), { grams: 75, unit: null });
});

test('a busca acha pelo nome, sem acento, por outro nome e pela marca', () => {
  assert.equal(searchFoods('arroz')[0]!.food.name, 'Arroz branco');
  assert.equal(searchFoods('pao de forma')[0]!.food.name, 'Pão de forma');
  assert.equal(searchFoods('BROCOLIS')[0]!.food.name, 'Brócolis');
  assert.ok(searchFoods('espaguete').some((h) => h.food.id === 'macarrao'));
  assert.deepEqual(searchFoods('pão de forma wickbold').find((h) => h.food.id === 'pao-de-forma')?.brand, 'Wickbold');
  assert.ok(searchFoods('bananaa').some((h) => h.food.id === 'banana'));
  assert.equal(searchFoods('xyzxyz').length, 0);
  assert.ok(searchFoods('', 'fruta').every((h) => h.food.group === 'fruta'));
});

test('a marca troca os valores, e tirar a marca volta ao comum', () => {
  const plain = usualItem(food('pao-de-forma'));
  const [brand, kcal] = food('pao-de-forma').brands![0]!;
  const branded = withBrand(plain, food('pao-de-forma'), brand);
  assert.equal(branded.brand, brand);
  assert.equal(valuesOf(branded)[0], (kcal * plain.grams) / 100);
  assert.deepEqual(withBrand(branded, food('pao-de-forma'), null), plain);
});

test('as trocas têm quase as mesmas calorias, sem repetir o alimento', () => {
  for (const id of ['arroz-branco', 'frango-grelhado', 'pao-frances', 'feijao-carioca', 'banana', 'mucarela', 'azeite', 'iogurte-natural', 'brocolis', 'leite-integral']) {
    const item = usualItem(food(id));
    const kcal = valuesOf(item)[0];
    const swaps = swapsFor(item, new Set());
    assert.ok(swaps.length >= 8, `${id}: ${swaps.length}`);
    for (const s of swaps) {
      assert.notEqual(s.item.food, id);
      assert.ok(Math.abs(s.kcal - kcal) <= Math.max(8, kcal * 0.12), `${id} → ${nameOf(s.item)}: ${s.kcal} contra ${kcal}`);
    }
    const quick = quickSwaps(swaps);
    assert.equal(quick.length, 4);
    assert.equal(new Set(quick.map((s) => s.item.food)).size, 4);
  }
});

test('a troca respeita o que a pessoa não come e não oferece bebida com álcool', () => {
  const avoid = avoidOf('vegetariana', [], ['lactose']);
  for (const s of swapsFor(usualItem(food('ovo-cozido')), avoid)) assert.ok(allowed(food(s.item.food), avoid), s.item.food);
  assert.ok(!swapsFor(usualItem(food('suco-de-laranja')), new Set()).some((s) => ['cerveja', 'vinho-tinto', 'cachaca'].includes(s.item.food)));
});

test('alergia vira aviso, com o nome do que a pessoa evita', () => {
  const avoid = avoidOf('flexivel', [], ['lactose', 'amendoim']);
  assert.equal(warningOf(food('pasta-de-amendoim'), avoid), 'Contém amendoim');
  assert.equal(warningOf(food('leite-sem-lactose'), avoid), null);
  assert.equal(warningOf(food('arroz-branco'), avoid), null);
  assert.equal(warningOf(food('vatapa'), avoidOf('flexivel', ['frutos_do_mar', 'peixe'], ['castanhas'])), 'Contém frutos do mar, castanhas e peixe');
});

test('o alimento cadastrado pela pessoa carrega os próprios valores', () => {
  const own = { food: OWN, name: 'Bolo da vó', v: [300, 5, 50, 9, 1] as [number, number, number, number, number], grams: 50, unit: null };
  assert.equal(nameOf(own), 'Bolo da vó');
  assert.equal(valuesOf(own)[0], 150);
  assert.equal(swapsFor(own, new Set()).length, 0);
});

test('toda alergia e restrição do cadastro tira algum alimento: nenhuma passa calada', () => {
  for (const { value } of ALLERGIES) assert.ok(avoidOf('', [], [value]).size > 0, `alergia ${value}`);
  for (const { value } of RESTRICTIONS) assert.ok(avoidOf('', [value], []).size > 0, `restrição ${value}`);
  for (const { value } of DIET_STYLES) if (/vege|vega|pesc/.test(value)) assert.ok(avoidOf(value, [], []).size > 0, `estilo ${value}`);
});

test('buscar a marca que também é apelido do alimento já traz a marca', () => {
  assert.equal(searchFoods('ninho').find((h) => h.food.id === 'leite-em-po')?.brand, 'Ninho');
});
