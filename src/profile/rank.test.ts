import assert from 'node:assert/strict';
import { test } from 'node:test';

import { board, rankOf, type Ranked } from './rank.ts';
import type { Activity } from './types';

const now = new Date(2026, 11, 29, 15);
const workout = (back: number, modality: Activity['modality'] = 'gym') =>
  ({ id: `${back}${modality}`, modality, startAt: new Date(2026, 11, 29 - back, 9), durationS: 60 }) as Activity;
const person = (id: string, days: number, record: number, until = new Date(2026, 11, 31)): Ranked => ({ id, name: id, days, record, modality: 'run', until });

test('a sequência vale até o fim do dia seguinte ao último treino', () => {
  assert.deepEqual(rankOf([workout(0), workout(1)], now)?.until, new Date(2026, 11, 31));
  assert.deepEqual(rankOf([workout(1), workout(2)], now)?.until, new Date(2026, 11, 30));
});

test('sem sequência, não há o que mostrar', () => {
  assert.equal(rankOf([], now), null);
  assert.equal(rankOf([workout(2)], now), null);
});

test('treino vindo de um app de saúde não entra na conta', () => {
  const run = { ...workout(0, 'run'), fromHealth: true };
  assert.equal(rankOf([run], now), null);
  assert.equal(rankOf([run, workout(1), workout(2)], now)?.days, 2);
});

test('a cor é a do treino mais feito nas últimas duas semanas', () => {
  const old = Array.from({ length: 20 }, (_, i) => workout(20 + i, 'run'));
  const r = rankOf([workout(0, 'home'), workout(1), workout(2), ...old], now);
  assert.equal(r?.modality, 'gym');
  assert.equal(r?.days, 3);
  assert.equal(r?.record, 20);
});

test('empate: o maior recorde vai na frente; bloqueado e vencido saem', () => {
  const list = board([person('a', 5, 5), person('b', 5, 30), person('c', 9, 9), person('d', 50, 50), person('e', 60, 60, now)], new Set(['d']), now);
  assert.deepEqual(list.map((p) => p.id), ['c', 'b', 'a']);
});
