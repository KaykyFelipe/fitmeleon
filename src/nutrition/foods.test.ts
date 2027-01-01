import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { FOODS } from './food-list.ts';
import { allowed, amountText, avoidOf, foodOf, fullAmount, nameOf, OWN, quickSwaps, searchFoods, settled, snap, sumOf, swapsFor, unitName, usualItem, valuesOf, warningOf, withBrand, type Item } from './foods.ts';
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

test('os alimentos do dia a dia têm os valores da TACO', () => {
  const taco: Record<string, number[]> = {
    'arroz-branco': [128, 2.5, 28.1, 0.2], 'feijao-carioca': [76, 4.8, 13.6, 0.5], 'frango-grelhado': [159, 32, 0, 2.5], patinho: [219, 35.9, 0, 7.3], 'ovo-cozido': [146, 13.3, 0.6, 9.5],
    mucarela: [330, 22.6, 3, 25.2], 'queijo-prato': [360, 22.7, 1.9, 29.1], 'queijo-minas': [264, 17.4, 3.2, 20.2], 'pao-frances': [300, 8, 58.6, 3.1], 'pao-integral': [253, 9.4, 49.9, 3.7], 'pao-de-queijo': [363, 5.1, 34.2, 24.6],
    'iogurte-natural': [51, 4.1, 1.9, 3], banana: [98, 1.3, 26, 0.1], aveia: [394, 13.9, 66.6, 8.5], 'leite-de-coco': [166, 1, 2.2, 18.4], manteiga: [726, 0.4, 0.1, 82.4], presunto: [94, 14.3, 2.1, 2.7],
  };
  for (const [id, v] of Object.entries(taco)) assert.deepEqual(food(id).v.slice(0, 4), v, id);
});

test('uma fatia de muçarela tem a proteína de um ovo', () => {
  const slice = valuesOf(usualItem(food('mucarela')))[1];
  const egg = valuesOf({ food: 'ovo-cozido', grams: 50, unit: 0 })[1];
  assert.equal(fullAmount(usualItem(food('mucarela'))), '1 fatia · 30 g');
  assert.ok(Math.abs(slice - egg) < 0.3, `${slice} e ${egg}`);
});

test('uma marca não traz a proteína de outro tipo de produto', () => {
  const brands = (id: string) => food(id).brands!;
  assert.ok(brands('mucarela').every(([, , p]) => p > 18));
  assert.ok(brands('whey-protein').every(([, , p]) => p > 45));
  assert.ok(brands('manteiga').every(([, , p]) => p < 2));
});

test('o produto com cadastro pela metade entra no alimento certo, por 100 g', () => {
  const brand = (id: string, name: string) => food(id).brands!.find(([b]) => b === name)!;
  assert.equal(brand('requeijao-light', 'Nestlé')[1], 143.3);
  assert.deepEqual(brand('whey-isolado', 'Growth').slice(1, 3), [386.7, 90]);
  assert.ok(brand('whey-protein', 'Growth') && brand('whey-protein', 'Dux') && brand('whey-isolado', 'Dux'));
});

test('o que foi salvo com o peso antigo da medida guarda as gramas', () => {
  const old = (id: string, grams: number, unit: number | null = 0) => settled({ food: id, grams, unit });
  assert.equal(fullAmount(old('mucarela', 15)), '1 fatia fina · 15 g');
  assert.equal(fullAmount(old('mucarela', 30)), '1 fatia · 30 g');
  assert.equal(fullAmount(old('azeite', 8)), '2 colheres de chá · 8 g');
  assert.equal(fullAmount(old('feijao-carioca', 150)), '1½ conchas · 150 g');
  assert.equal(fullAmount(usualItem(food('queijo-coalho'))), '1 espeto · 60 g');
  assert.equal(old('frango-grelhado', 95, null).unit, null);
  assert.equal(old('arroz-branco', 50).unit, null);
});

test('a porção de cada marca é a do rótulo dela', () => {
  const pick = (id: string, brand: string) => withBrand(usualItem(foodOf(id)!), foodOf(id)!, brand);
  // Quatro M&M's não são 24 g.
  const mm = pick('chocolate-ao-leite', "M&M's");
  assert.equal(fullAmount(mm), '1 punhado · 25 g');
  const four = { ...mm, unit: 2, grams: 4 };
  assert.equal(amountText(four), '4 unidades');
  assert.ok(valuesOf(four)[0] < 25);
  assert.equal(fullAmount(pick('chocolate-ao-leite', 'Garoto')), '1 porção · 25 g');
  assert.equal(fullAmount(pick('barra-de-proteina', 'Bold')), '1 unidade · 60 g');
  assert.equal(fullAmount(pick('whey-protein', 'Max Titanium')), '1 medida · 40 g');
  assert.equal(fullAmount(pick('energetico', 'TNT')), '1 lata · 269 ml');
  assert.equal(fullAmount(pick('energetico-zero', 'TNT')), '1 lata · 269 ml');
  assert.equal(fullAmount(pick('energetico', 'Monster')), '1 latão · 473 ml');
});

test('trocar de marca acerta a medida, e gramas escolhidas continuam iguais', () => {
  const food = foodOf('chocolate-ao-leite')!;
  const grams = { food: food.id, grams: 40, unit: null };
  assert.equal(withBrand(grams, food, "M&M's").grams, 40);
  assert.equal(withBrand({ food: food.id, grams: 90, unit: 2 }, food, "M&M's").grams, 90);
  // Ida e volta.
  assert.deepEqual(withBrand(withBrand(usualItem(food), food, "M&M's"), food, null), usualItem(food));
});

test("um M&M's salvo como 4 unidades de 6 g volta com as mesmas gramas e a medida certa", () => {
  const old: Item = { food: 'chocolate-ao-leite', brand: "M&M's", grams: 24, unit: 0 };
  assert.equal(settled(old).grams, 24);
  assert.equal(amountText(settled(old)), '24 unidades');
  assert.equal(amountText(settled({ food: 'chocolate-ao-leite', grams: 24, unit: 0 })), '4 quadradinhos');
});

test('toda medida de marca é de uma marca do alimento e tem peso possível', () => {
  for (const f of FOODS)
    for (const [brand, [n, units]] of Object.entries(f.own ?? {})) {
      assert.ok(f.brands?.some(([b]) => b === brand), `${f.id} ${brand}`);
      assert.ok(n >= 1 && units.length > 0 && units.every(([key, g]) => unitName(key) !== unitName('porc') || key === 'porc' ? g > 0 : false), `${f.id} ${brand}`);
      assert.equal(new Set(units.map(([key]) => key)).size, units.length, `${f.id} ${brand}: medida repetida`);
      const [mine, usual] = [n * units[0]![1], f.n * f.units[0]![1]];
      assert.ok(mine >= usual * 0.3 && mine <= usual * 2.6, `${f.id} ${brand}: ${mine} g, e o comum são ${usual} g`);
    }
});

test('as marcas mais conhecidas estão na lista', () => {
  const has: Record<string, string[]> = {
    energetico: ['Red Bull', 'Monster', 'TNT', 'Baly', 'Fusion'], 'energetico-zero': ['Red Bull', 'Monster', 'TNT', 'Baly'], 'creme-de-avela': ['Nutella'], 'chocolate-recheado': ['Snickers', 'Twix', 'Prestígio', 'Charge'],
    'biscoito-wafer': ['Bis', 'KitKat', 'Trento'], 'biscoito-recheado': ['Oreo', 'Trakinas', 'Passatempo'], cerveja: ['Heineken', 'Budweiser', 'Corona', 'Amstel'], 'macarrao-instantaneo': ['Nissin', 'Cup Noodles'],
  };
  for (const [id, names] of Object.entries(has)) for (const name of names) assert.ok(foodOf(id)?.brands?.some(([b]) => b === name), `${id} ${name}`);
});

test("a busca acha M&M's de qualquer jeito que se escreva", () => {
  for (const text of ['m&m', "M&M's", 'mm', 'mms', 'm&ms']) {
    const hits = searchFoods(text);
    assert.deepEqual([hits[0]?.food.id, hits[0]?.brand], ['chocolate-ao-leite', "M&M's"], text);
  }
  assert.equal(searchFoods('tnt')[0]?.brand, 'TNT');
  assert.ok(searchFoods('hellmanns').some((h) => h.brand === "Hellmann's"));
});
