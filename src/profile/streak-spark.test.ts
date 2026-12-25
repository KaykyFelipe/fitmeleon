/// <reference types="node" />
// Testes das contas da tela da Sequência. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { weekGrid } from './stats.ts';
import { phrase, reels, spark } from './streak-spark.ts';
import type { Activity } from './types.ts';

// Quarta-feira.
const now = new Date(2026, 11, 23, 15);
const at = (daysAgo: number, patch: Partial<Activity> = {}): Activity => ({
  id: String(daysAgo), modality: 'gym', title: '', startAt: new Date(2026, 11, 23 - daysAgo, 7), durationS: 1800,
  calories: null, run: null, sets: [], wod: null, moves: [], ...patch,
});

test('cada dia com treino soma um, e o primeiro da semana faz a festa inteira', () => {
  // Terça, segunda e hoje: a semana já tinha treino.
  assert.deepEqual(spark([at(1), at(2)], at(0), now), { full: false, from: 2, lit: 2 });
  // Só o domingo antes: na segunda-feira, a semana ainda estava vazia.
  const monday = new Date(2026, 11, 21, 15);
  assert.deepEqual(spark([at(3), at(4)], at(2), monday), { full: true, from: 2, lit: 0 });
});

test('depois de um dia sem treino, a chama nasce de novo', () => {
  assert.deepEqual(spark([], at(0), now), { full: true, from: 0, lit: 2 });
  assert.deepEqual(spark([at(2), at(3)], at(0), now), { full: true, from: 0, lit: 2 });
});

test('o sétimo dia seguido ganha a festa inteira', () => {
  assert.deepEqual(spark([1, 2, 3, 4, 5, 6].map((d) => at(d)), at(0), now), { full: true, from: 6, lit: 2 });
});

test('o segundo treino do dia e salvar de novo o mesmo não acendem nada a mais', () => {
  assert.equal(spark([at(0, { id: 'cedo' }), at(1)], at(0), now), null);
  assert.deepEqual(spark([at(0), at(1)], at(0), now), { full: false, from: 1, lit: 2 });
});

test('um treino de ontem que liga duas pontas acende o dia dele', () => {
  assert.deepEqual(spark([at(0), at(2)], at(1), now), { full: false, from: 1, lit: 1 });
});

test('um treino antigo só conta se emendar na sequência de hoje', () => {
  assert.deepEqual(spark([at(0), at(1), at(2)], at(3), now), { full: false, from: 3, lit: null });
  assert.equal(spark([at(0)], at(40), now), null);
});

test('a semana tem sete dias, de segunda a domingo, mesmo virando o mês', () => {
  const week = weekGrid([at(0), at(2, { modality: 'run' })], new Date(2026, 11, 31, 9));
  assert.deepEqual(week.map((d) => d.day), [28, 29, 30, 31, 1, 2, 3]);
  assert.deepEqual(weekGrid([at(0), at(2, { modality: 'run' })], now).map((d) => d.modality), ['run', null, 'gym', null, null, null, null]);
  assert.deepEqual(weekGrid([], now).map((d) => d.future), [false, false, false, true, true, true, true]);
});

test('a frase acompanha a situação', () => {
  const none = weekGrid([], now);
  const yesterday = weekGrid([at(1)], now);
  const one = weekGrid([at(0)], now);
  const two = weekGrid([at(0), at(1)], now);
  assert.equal(phrase(false, 0, none), 'Um treino hoje acende a chama.');
  assert.equal(phrase(false, 7, yesterday), 'A chama está acesa.\nTreine hoje para ela crescer.');
  assert.equal(phrase(true, 1, one), 'Chama acesa.\nAmanhã ela cresce com você.');
  assert.equal(phrase(true, 5, one), 'Mais um dia.\nMais lenha na chama.');
  assert.equal(phrase(true, 5, two), '2 dias de treino nesta semana.\nMais lenha na chama.');
  assert.equal(phrase(true, 30, two), 'Um mês inteiro.\nJá é parte de você.');
  const whole = weekGrid(Array.from({ length: 7 }, (_, i) => at(i + 3)), new Date(2026, 11, 20, 20));
  assert.equal(phrase(true, 9, whole), 'Sete de sete.\nSemana completa.');
});

test('os algarismos rolam cada um do seu lugar', () => {
  assert.deepEqual(reels(9, 10), [{ from: 0, to: 1 }, { from: 9, to: 0 }]);
  assert.deepEqual(reels(3, 4), [{ from: 3, to: 4 }]);
  assert.deepEqual(reels(99, 100), [{ from: 0, to: 1 }, { from: 9, to: 0 }, { from: 9, to: 0 }]);
  assert.deepEqual(reels(12, 12), [{ from: 1, to: 1 }, { from: 2, to: 2 }]);
});
