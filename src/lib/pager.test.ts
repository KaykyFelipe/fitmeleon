import assert from 'node:assert/strict';
import { test } from 'node:test';

import { landOn, pageAt } from './pager.ts';

const W = 390;

test('a página anda junto com o dedo', () => {
  assert.equal(pageAt(0, -W / 2, W, 3), 0.5);
  assert.equal(pageAt(1, W, W, 3), 0);
  assert.equal(pageAt(1, -W, W, 3), 2);
});

test('antes da primeira e depois da última, ela resiste', () => {
  const before = pageAt(0, 200, W, 3);
  const after = pageAt(2, -200, W, 3);
  assert.ok(before < 0 && before > -200 / W);
  assert.ok(after > 2 && after < 2 + 200 / W);
});

test('devagar, a troca vale a partir de um terço da página', () => {
  assert.equal(landOn(0, 0.2, 0, 3), 0);
  assert.equal(landOn(0, 0.4, 0, 3), 1);
  assert.equal(landOn(1, 0.6, 0, 3), 0);
  assert.equal(landOn(1, 0.85, 0, 3), 1);
});

test('um peteleco troca andando pouco, e voltar o dedo desiste', () => {
  assert.equal(landOn(0, 0.08, -900, 3), 1);
  assert.equal(landOn(1, 0.92, 900, 3), 0);
  // Rápido demais para a página ter saído do lugar.
  assert.equal(landOn(0, 0, -900, 3), 1);
  assert.equal(landOn(0, 0.6, 900, 3), 0);
  assert.equal(landOn(1, 0.4, -900, 3), 1);
});

test('nunca sai das páginas que existem nem pula uma', () => {
  assert.equal(landOn(0, -0.2, 2000, 3), 0);
  assert.equal(landOn(2, 2.2, -2000, 3), 2);
  assert.equal(landOn(0, 1, -3000, 3), 1);
});

test('pegar a página no meio do caminho continua de onde ela está', () => {
  assert.equal(landOn(0.7, 0.75, 0, 3), 1);
  assert.equal(landOn(0.3, 0.6, 0, 3), 1);
});
