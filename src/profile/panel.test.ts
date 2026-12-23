/// <reference types="node" />
// Testes da aba Evolução. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { barsOf, compare, muscleSets, periodOf, recordsIn, tail, usedIn } from './panel.ts';
import type { Activity } from './types.ts';

// Terça-feira.
const now = new Date(2026, 11, 22, 15);
const at = (daysAgo: number, patch: Partial<Activity> = {}): Activity => ({
  id: String(daysAgo), modality: 'run', title: '', startAt: new Date(2026, 11, 22 - daysAgo, 7), durationS: 1800,
  calories: null, run: null, sets: [], wod: null, moves: [], ...patch,
});
const run = (daysAgo: number, km: number) => at(daysAgo, { run: { distanceM: km * 1000, elevationM: null } });
const gym = (daysAgo: number, ...sets: [string, number, number][]) =>
  at(daysAgo, { modality: 'gym', durationS: 3600, sets: sets.map(([exercise, reps, weightKg]) => ({ exercise, reps, weightKg, record: false })) });
const day = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');

test('os períodos seguem o calendário e o de antes para no mesmo dia da semana', () => {
  const weeks = periodOf('4s', now);
  assert.deepEqual([weeks.from, weeks.to, weeks.before.from, weeks.before.to].map(day), ['2026-11-30', '2026-12-23', '2026-11-2', '2026-11-25']);
  assert.equal(weeks.bars.length, 4);
  // Três semanas inteiras, segunda e terça.
  assert.equal(weeks.pieces.length, 23);
  assert.equal(periodOf('12s', now).pieces.length, 12);
  const year = periodOf('12m', now);
  assert.deepEqual([year.from, year.before.from, year.before.to].map(day), ['2026-1-1', '2025-1-1', '2025-12-23']);
  assert.equal(year.bars.length, 12);
  assert.equal(day(year.pieces[0].from), '2025-12-29');
  assert.equal(day(year.pieces[year.pieces.length - 1].from), '2026-12-21');
});

test('a cauda pega a modalidade que durou mais e deixa apagado o que não teve treino', () => {
  const pieces = tail([at(0), at(0, { modality: 'home', durationS: 2400 }), at(2), at(40)], periodOf('4s', now));
  assert.deepEqual(pieces.slice(-4), [null, 'run', null, 'home']);
  assert.equal(pieces.filter(Boolean).length, 2);
});

test('barras: tempo de todas em horas, ou a medida da modalidade', () => {
  const list = [run(0, 8), run(1, 12), run(8, 5), gym(1, ['Supino reto', 10, 100]), run(60, 30)];
  const period = periodOf('4s', now);
  const all = barsOf(list, period, null);
  assert.deepEqual(all.bars.map((b) => b.value), [0, 0, 0.5, 2]);
  assert.deepEqual(all.bars[3].parts.map((p) => p.modality), ['run', 'gym']);
  assert.equal(all.format(all.total), '2h30');
  const km = barsOf(list, period, 'run');
  assert.equal(km.format(km.total), '25 km');
  assert.equal(km.top, 20);
  // 23 dias são pouco mais de três semanas: a semana que corre não conta inteira.
  assert.equal(Math.round(km.perWeek * 100) / 100, 7.61);
  assert.equal(barsOf(list, period, 'gym').format(1), '1 t');
  // Quem começou há 14 dias divide por duas semanas; quem começou hoje, por uma.
  assert.equal(barsOf([run(0, 8), run(13, 12)], period, 'run').perWeek, 10);
  assert.equal(barsOf([run(0, 8)], period, 'run').perWeek, 8);
  assert.deepEqual(usedIn(list, period), ['run', 'gym']);
});

test('só compara quando o histórico cobre o período de antes', () => {
  const period = periodOf('4s', now);
  assert.equal(compare([run(0, 8), run(30, 5)], period), null);
  assert.equal(compare([], period), null);
  // 27 de novembro cai entre os dois períodos iguais e fica fora dos dois.
  const rows = compare([run(0, 8), run(3, 4), run(25, 50), run(30, 5), run(48, 3)], period);
  assert.deepEqual(rows?.map((r) => [r.label, r.now, r.before]), [['Dias com treino', 2, 2], ['Tempo de treino', 1, 1], ['Distância', 12, 8]]);
});

test('recordes: só os batidos no período, com o ganho sobre a marca de antes', () => {
  const list = [
    gym(60, ['Supino reto', 10, 40]), gym(20, ['Supino reto', 10, 42.5]), gym(5, ['Supino reto', 8, 45], ['Remada curvada', 10, 50]), gym(2, ['Barra fixa', 6, 0]),
    run(50, 10), run(1, 12), run(0, 9),
    at(3, { modality: 'crossfit', wod: { name: 'Fran', format: 'For Time', result: '6:10', rx: true, record: true } }),
  ];
  const found = recordsIn(list, periodOf('4s', now));
  assert.deepEqual(found.map((r) => [r.title, r.value, r.gain, r.times]), [
    ['Corrida mais longa', '12 km', '+2 km', 1],
    ['Fran', '6:10', null, 1],
    ['Supino reto', '45 kg', '+5 kg', 2],
  ]);
  assert.deepEqual(recordsIn([run(0, 5)], periodOf('4s', now)), []);
});

test('recordes: cada tipo de corrida tem a sua mais longa', () => {
  const go = (daysAgo: number, kind: 'run' | 'walk' | 'ride', km: number) => at(daysAgo, { run: { kind, distanceM: km * 1000, elevationM: null } });
  const found = recordsIn([go(50, 'run', 10), go(50, 'walk', 3), go(2, 'ride', 40), go(1, 'run', 12), go(0, 'walk', 4)], periodOf('4s', now));
  assert.deepEqual(found.map((r) => [r.title, r.value, r.gain, r.kind]), [['Caminhada mais longa', '4 km', '+1 km', 'walk'], ['Corrida mais longa', '12 km', '+2 km', 'run']]);
});

test('músculos: conta a série uma vez para cada músculo, sem corrida nem nome desconhecido', () => {
  const sets = muscleSets([gym(1, ['Supino reto', 10, 40], ['Supino reto', 10, 40], ['Meu exercício', 10, 5]), gym(90, ['Agachamento livre', 10, 60]), run(0, 8)], periodOf('4s', now));
  assert.equal(sets.get('chest'), 2);
  assert.equal(sets.get('triceps'), 2);
  assert.equal(sets.has('quads'), false);
  const drop = gym(1, ['Supino reto', 10, 40], ['Supino reto', 8, 32]);
  drop.sets[1].drop = true;
  assert.equal(muscleSets([drop], periodOf('4s', now)).get('chest'), 1, 'drop-set é a mesma série');
});
