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

test('o primeiro treino da semana acende a semana e o dia', () => {
  assert.deepEqual(spark([at(7), at(14)], at(0), now), { kind: 'week', from: 2, lit: 2 });
});

test('o primeiro treino de todos sai do zero', () => {
  assert.deepEqual(spark([], at(0), now), { kind: 'week', from: 0, lit: 2 });
});

test('com a semana garantida, o primeiro treino de hoje acende só o dia', () => {
  assert.deepEqual(spark([at(1), at(7)], at(0), now), { kind: 'day', from: 2, lit: 2 });
});

test('o segundo treino do dia não acende nada', () => {
  assert.equal(spark([at(0, { id: 'cedo' }), at(7)], at(0), now), null);
});

test('salvar de novo o mesmo treino não conta duas vezes', () => {
  assert.deepEqual(spark([at(0), at(7)], at(0), now), { kind: 'week', from: 1, lit: 2 });
});

test('um treino de ontem, com a semana já garantida, não abre a tela', () => {
  assert.equal(spark([at(0), at(7)], at(1), now), null);
});

test('um treino antigo que liga duas pontas acende a semana, sem dia para acender', () => {
  assert.deepEqual(spark([at(0), at(14), at(21)], at(7), now), { kind: 'week', from: 1, lit: null });
});

test('um treino antigo e solto não abre a tela', () => {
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
  const one = weekGrid([at(0)], now);
  const two = weekGrid([at(0), at(1)], now);
  assert.equal(phrase(null, 0, none), 'O primeiro treino acende a chama.');
  assert.equal(phrase(null, 3, none), 'Um treino até domingo mantém a chama acesa.');
  assert.equal(phrase('week', 1, one), 'Chama acesa.\nUm treino por semana já não deixa apagar.');
  assert.equal(phrase('week', 5, one), 'Semana garantida.\nO que vier agora é mais lenha.');
  assert.equal(phrase('week', 12, one), 'Três meses seguidos.\nJá é parte de você.');
  assert.equal(phrase('day', 5, two), '2 dias de treino nesta semana.\nMais lenha na chama.');
  assert.equal(phrase('day', 5, weekGrid(Array.from({ length: 7 }, (_, i) => at(i)), new Date(2026, 11, 20, 20)).map((d) => ({ ...d, modality: 'gym' as const }))), 'Sete de sete.\nSemana completa.');
});

test('os algarismos rolam cada um do seu lugar', () => {
  assert.deepEqual(reels(9, 10), [{ from: 0, to: 1 }, { from: 9, to: 0 }]);
  assert.deepEqual(reels(3, 4), [{ from: 3, to: 4 }]);
  assert.deepEqual(reels(99, 100), [{ from: 0, to: 1 }, { from: 9, to: 0 }, { from: 9, to: 0 }]);
  assert.deepEqual(reels(12, 12), [{ from: 1, to: 1 }, { from: 2, to: 2 }]);
});
