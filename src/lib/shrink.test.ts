import assert from 'node:assert/strict';
import { test } from 'node:test';

import { between, named, seen } from './shrink.ts';

test('com a barra inteira, tudo aparece; encolhida, só a casa', () => {
  for (const p of [0, -0.02]) for (const i of [1, 2, 3, 4]) assert.equal(seen(p, i, 5), 1);
  for (const p of [1, 1.02]) for (const i of [1, 2, 3, 4]) assert.equal(seen(p, i, 5), 0);
  assert.equal(named(0), 1);
  assert.equal(named(1), 0);
});

test('a aba mais longe da casa some primeiro', () => {
  const now = [1, 2, 3, 4].map((i) => seen(0.3, i, 5));
  for (let i = 1; i < now.length; i += 1) assert.ok(now[i] < now[i - 1], now.join(' '));
});

test('a mola não passa dos valores presos', () => {
  assert.equal(between(1.02, 8, 0), 0);
  assert.equal(between(-0.02, 8, 0), 8);
  assert.equal(between(0.5, 8, 0), 4);
});
