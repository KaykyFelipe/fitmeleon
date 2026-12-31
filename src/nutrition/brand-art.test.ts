import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { FOODS } from './food-list.ts';

const root = new URL('../../', import.meta.url);
const text = readFileSync(new URL('src/nutrition/brand-art.ts', root), 'utf8');
const lines = [...text.matchAll(/^ {2}"(.+)\|(.+)": require\('\.\.\/\.\.\/(.+)'\),$/gm)].map(([, food, brand, file]) => ({ food: food!, brand: brand!, file: file! }));

test('toda embalagem é de um alimento e de uma marca da tabela', () => {
  assert.ok(lines.length > 400);
  for (const { food, brand } of lines) {
    const found = FOODS.find((f) => f.id === food);
    assert.ok(found, food);
    assert.ok(found.brands?.some(([name]) => name === brand), `${food} ${brand}`);
  }
});

test('nenhuma foto falta nem sobra na pasta', () => {
  for (const { file } of lines) assert.ok(existsSync(new URL(file, root)), file);
  assert.equal(readdirSync(new URL('assets/food/marcas/', root)).length, lines.length);
});

test('o leite em pó Ninho mostra o Ninho', () => {
  assert.ok(lines.some((l) => l.food === 'leite-em-po' && l.brand === 'Ninho'));
  assert.ok(lines.some((l) => l.food === 'leite-em-po' && l.brand === 'Itambé'));
});
