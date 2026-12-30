import assert from 'node:assert/strict';
import { test } from 'node:test';

import { menuTail, podiumTail } from './tail.ts';

const spots = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

test('a cauda do menu passa pelo centro de cada item', () => {
  const d = menuTail(56, 126, [206, 279, 352], 58);
  for (const y of [206, 279, 352]) assert.ok(d.includes(`56 ${y}`), String(y));
  assert.ok(!d.includes('NaN'));
});

test('sem espaço para enrolar, ela para no último item', () => {
  assert.ok(menuTail(56, 126, [206, 279], 0).endsWith('56 279'));
});

test('a cauda pequena balança menos e se enrola logo abaixo do último item', () => {
  const d = menuTail(52, 71, [111, 157], 17, { sway: 11, drop: 12 });
  const all = spots(d);
  for (let i = 0; i < all.length; i += 2) {
    assert.ok(all[i] >= 40.9 && all[i] <= 86.1, `x ${all[i]}`);
    assert.ok(all[i + 1] <= 157 + 12 + 34.1, `y ${all[i + 1]}`);
  }
});

test('o enrolado do menu não sai pela esquerda da linha', () => {
  const d = menuTail(56, 126, [206], 58);
  const curl = spots(d.slice(d.lastIndexOf('C')).split('L').slice(1).join(' '));
  for (let i = 0; i < curl.length; i += 2) assert.ok(curl[i] >= 55.9, String(curl[i]));
});

test('o pódio cabe na largura e não passa do chão nem do degrau mais alto', () => {
  const d = podiumTail(361, 180, [0, 54, 84]);
  assert.ok(!d.includes('NaN'));
  const all = spots(d);
  for (let i = 0; i < all.length; i += 2) {
    assert.ok(all[i] >= 0 && all[i] <= 361, `x ${all[i]}`);
    assert.ok(all[i + 1] >= 0 && all[i + 1] <= 180.1, `y ${all[i + 1]}`);
  }
});
