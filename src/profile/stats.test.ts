/// <reference types="node" />
// Testes das contas do Resumo. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chartData, formatHours, monthGrid, niceTop, startOfWeek, streak, todayModality, weekNumbers } from './stats.ts';
import type { Activity } from './types.ts';

// Terça-feira.
const now = new Date(2026, 11, 22, 15);
const at = (daysAgo: number, patch: Partial<Activity> = {}): Activity => ({
  id: String(daysAgo), modality: 'run', title: '', startAt: new Date(2026, 11, 22 - daysAgo, 7), durationS: 1800,
  calories: null, run: null, sets: [], wod: null, moves: [], ...patch,
});

test('a semana vai de segunda a domingo', () => {
  assert.equal(startOfWeek(now).getDate(), 21);
  assert.equal(startOfWeek(new Date(2026, 11, 27, 23, 59)).getDate(), 21);
  assert.equal(startOfWeek(new Date(2026, 11, 28)).getDate(), 28);
});

test('corrida: soma só a semana atual e a própria modalidade', () => {
  const run = (daysAgo: number, km: number) => at(daysAgo, { run: { distanceM: km * 1000, elevationM: 43 } });
  const list = [run(0, 8.2), run(1, 12.4), run(2, 30), at(0, { modality: 'home' })];
  assert.deepEqual(weekNumbers(list, 'run', now).map((n) => n.value), ['20,6 km', '1h00', '86 m']);
});

test('corrida: a caminhada soma quilômetros; a pedalada só soma tempo', () => {
  const go = (kind: 'run' | 'walk' | 'ride') => at(0, { run: { kind, distanceM: 4000, elevationM: null } });
  const list = [go('run'), go('walk'), go('ride')];
  assert.deepEqual(weekNumbers(list, 'run', now).map((n) => n.value), ['8 km', '1h30', '0 m']);
  assert.equal(chartData(list, 'run', now).values[11], 8);
});

test('academia: volume é repetições vezes carga', () => {
  const list = [at(1, { modality: 'gym', sets: [10, 5].map((reps) => ({ exercise: 'Supino', reps, weightKg: 100, record: false })) })];
  assert.deepEqual(weekNumbers(list, 'gym', now).map((n) => n.value), ['1,5 t', '30min', '2']);
});

test('academia: drop-set soma volume, mas não é série nova', () => {
  const list = [at(1, { modality: 'gym', sets: [100, 80, 60].map((weightKg, i) => ({ exercise: 'Supino', reps: 10, weightKg, record: false, ...(i > 0 && { drop: true }) })) })];
  assert.deepEqual(weekNumbers(list, 'gym', now).map((n) => n.value), ['2,4 t', '30min', '1']);
});

test('crossfit conta recordes e casa conta calorias', () => {
  const list = [at(0, { modality: 'crossfit', wod: { name: 'Fran', format: 'For Time', result: '', rx: true, record: true } }), at(1, { modality: 'home', calories: 210 })];
  assert.deepEqual(weekNumbers(list, 'crossfit', now).map((n) => n.value), ['1', '30min', '1']);
  assert.deepEqual(weekNumbers(list, 'home', now).map((n) => n.value), ['1', '30min', '210']);
});

test('gráfico: 12 semanas e a última é a atual', () => {
  const { values, months } = chartData([at(0, { modality: 'crossfit' }), at(77, { modality: 'crossfit' }), at(90, { modality: 'crossfit' })], 'crossfit', now);
  assert.equal(values.length, 12);
  assert.equal(values[11], 1);
  assert.equal(values[0], 1);
  assert.equal(values.reduce((a, b) => a + b, 0), 2);
  assert.deepEqual(months.map((m) => m.label), ['OUT', 'NOV', 'DEZ']);
});

test('conta nova: tudo zerado, sem número quebrado', () => {
  const { values, top } = chartData([], 'run', now);
  assert.ok(values.every((v) => v === 0));
  assert.equal(top, 2);
  assert.deepEqual(streak([], now), { weeks: 0, days: 0, record: 0 });
  assert.equal(weekNumbers([], 'run', now)[0].value, '0 km');
});

test('a escala cobre o maior valor', () => {
  for (const max of [0, 1, 2.1, 8.5, 20.6, 41, 99, 100, 340]) assert.ok(niceTop(max) >= max, String(max));
  assert.equal(niceTop(20.6), 30);
  assert.equal(niceTop(3), 4);
});

test('hoje sem treino ainda não quebra a sequência', () => {
  assert.deepEqual(streak([at(1), at(2), at(3)], now), { weeks: 2, days: 3, record: 3 });
  assert.equal(streak([at(2), at(3)], now).days, 0);
});

test('semana atual sem treino não quebra as semanas seguidas', () => {
  assert.equal(streak([at(3), at(10), at(17)], now).weeks, 3);
  assert.equal(streak([at(10), at(17)], now).weeks, 0);
});

test('recorde guarda a maior série de dias e dois treinos no dia contam uma vez', () => {
  const list = [at(0), at(0), at(20), at(21), at(22), at(23)];
  assert.deepEqual(streak(list, now), { weeks: 1, days: 1, record: 4 });
});

test('grade do mês: começa na segunda e vale o treino mais longo', () => {
  const cells = monthGrid([at(0), at(0, { modality: 'gym', durationS: 3600 })], 2026, 11, now);
  assert.equal(cells.length, 1 + 31);
  assert.equal(cells[0], null);
  const today = cells.find((c) => c?.today);
  assert.deepEqual(today, { day: 22, modality: 'gym', today: true, future: false });
  assert.equal(cells.find((c) => c?.day === 23)?.future, true);
});

test('tempo', () => {
  assert.equal(formatHours(0), '0min');
  assert.equal(formatHours(6540), '1h49');
});

test('a cor do dia vem do último treino de hoje', () => {
  assert.equal(todayModality([], now), null);
  assert.equal(todayModality([at(1)], now), null);
  const early = at(0, { modality: 'gym' });
  const late = at(0, { modality: 'home', startAt: new Date(2026, 11, 22, 12) });
  assert.equal(todayModality([early, late], now), 'home');
  assert.equal(todayModality([late, early], now), 'home');
});
