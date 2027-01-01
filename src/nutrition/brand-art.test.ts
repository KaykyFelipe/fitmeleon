import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { FOODS } from './food-list.ts';

const root = new URL('../../', import.meta.url);
const text = readFileSync(new URL('src/nutrition/brand-art.ts', root), 'utf8');
const lines = [...text.matchAll(/^ {2}"(.+)\|(.+)": require\('\.\.\/\.\.\/(.+)'\),$/gm)].map(([, food, brand, file]) => ({ food: food!, brand: brand!, file: file! }));

test('toda embalagem é de um alimento e de uma marca da tabela', () => {
  assert.ok(lines.length > 500);
  for (const { food, brand } of lines) {
    const found = FOODS.find((f) => f.id === food);
    assert.ok(found, food);
    assert.ok(found.brands?.some(([name]) => name === brand), `${food} ${brand}`);
  }
});

test('nenhuma foto falta nem sobra na pasta', () => {
  for (const { file } of lines) assert.ok(existsSync(new URL(file, root)), file);
  assert.equal(readdirSync(new URL('assets/food/marcas/', root)).filter((f) => f.endsWith('.webp')).length, lines.length);
});

test('toda foto tem a versão grande, para abrir na tela inteira', () => {
  const keys = (file: string) => [...readFileSync(new URL(`src/nutrition/${file}`, root), 'utf8').matchAll(/^ {2}['"](.+)['"]: require\('\.\.\/\.\.\/(.+)'\),$/gm)].map((m) => [m[1]!, m[2]!] as const);
  const big = new Map(keys('big-art.ts'));
  const small = [...keys('art.ts'), ...keys('brand-art.ts')].map(([k]) => k);
  assert.ok(small.length > 750);
  assert.deepEqual(small.filter((k) => !big.has(k)), []);
  for (const file of big.values()) assert.ok(existsSync(new URL(file, root)), file);
});

test('o leite em pó Ninho mostra o Ninho', () => {
  assert.ok(lines.some((l) => l.food === 'leite-em-po' && l.brand === 'Ninho'));
  assert.ok(lines.some((l) => l.food === 'leite-em-po' && l.brand === 'Itambé'));
});
