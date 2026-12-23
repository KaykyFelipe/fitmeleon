/// <reference types="node" />
// Testes dos tipos de treino. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { latest, OPTION_FIRST, OPTION_STEP, optionAt, toChoice } from './sports.ts';

test('o dedo escolhe a opção mais perto, e em cima da barra não escolhe nada', () => {
  assert.deepEqual([-10, 0, 20].map(optionAt), [null, null, null]);
  assert.deepEqual([0, 1, 2, 3].map((i) => optionAt(OPTION_FIRST + i * OPTION_STEP)), ['gym', 'run', 'crossfit', 'home']);
  assert.equal(optionAt(OPTION_FIRST + OPTION_STEP * 0.6), 'run');
  assert.equal(optionAt(900), 'home');
});

test('o que veio errado do aparelho ou do banco conta como nunca escolhido', () => {
  assert.equal(toChoice('natação', 5), null);
  assert.equal(toChoice(undefined, 5), null);
  assert.deepEqual(toChoice('run', 'ontem'), { sport: 'run', at: 0 });
});

test('vale a escolha mais nova entre o aparelho e o banco', () => {
  const [old, recent] = [{ sport: 'gym', at: 1 } as const, { sport: 'home', at: 2 } as const];
  assert.equal(latest(old, recent), recent);
  assert.equal(latest(recent, old), recent);
  assert.equal(latest(null, old), old);
  assert.equal(latest(null, null), null);
});
