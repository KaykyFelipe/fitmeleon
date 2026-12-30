import assert from 'node:assert/strict';
import { test } from 'node:test';

import { badgeOf } from './badge.ts';

const NOW = Date.UTC(2026, 11, 30);
const at = (days: number) => ({ toMillis: () => NOW + days * 86_400_000 });

test('o selo de dono é só de quem é dono, mesmo com plano', () => {
  assert.equal(badgeOf({ owner: true, plan: 'pro', planUntil: null }, NOW), 'owner');
  assert.equal(badgeOf({ owner: 'true' }, NOW), null);
});

test('o plano vale até a data, e o vitalício não acaba', () => {
  assert.equal(badgeOf({ plan: 'plus', planUntil: at(1) }, NOW), 'plus');
  assert.equal(badgeOf({ plan: 'pro', planUntil: null }, NOW), 'pro');
  assert.equal(badgeOf({ plan: 'pro', planUntil: at(-1) }, NOW), null);
});

test('plano desconhecido ou sem data não dá selo; o VIP antigo continua', () => {
  assert.equal(badgeOf({ plan: 'ouro', planUntil: null }, NOW), null);
  assert.equal(badgeOf({ plan: 'pro' }, NOW), null);
  assert.equal(badgeOf({ vip: true }, NOW), 'vip');
  assert.equal(badgeOf(undefined, NOW), null);
});
