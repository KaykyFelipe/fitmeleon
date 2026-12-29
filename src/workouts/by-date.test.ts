import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { byDate, openAtFirst } from './by-date.ts';

const at = (y: number, m: number, d: number, h = 7, modality: Activity['modality'] = 'gym'): Activity => ({
  id: `${y}-${m}-${d}-${h}`, modality, title: '', startAt: new Date(y, m - 1, d, h), durationS: 1800, calories: null, run: null, sets: [], wod: null, moves: [],
});
/** Quinta-feira. */
const NOW = new Date(2026, 11, 17, 20);

test('separa em partes, da mais nova à mais antiga', () => {
  const list = [at(2026, 12, 17), at(2026, 12, 16), at(2026, 12, 14), at(2026, 12, 13), at(2026, 12, 7), at(2026, 12, 6), at(2026, 11, 30), at(2025, 11, 2)];
  assert.deepEqual(byDate(list, NOW).map((g) => [g.title, g.activities.length]), [
    ['Hoje', 1], ['Ontem', 1], ['Esta semana', 1], ['Semana passada', 2], ['Dezembro', 1], ['Novembro', 1], ['Novembro de 2025', 1],
  ]);
});

test('na segunda, o domingo é ontem e o sábado é da semana passada', () => {
  const monday = new Date(2026, 11, 14, 9);
  assert.deepEqual(byDate([at(2026, 12, 12), at(2026, 12, 13)], monday).map((g) => g.title), ['Ontem', 'Semana passada']);
});

test('soma o tempo e conta os tipos, na ordem do app', () => {
  const [today] = byDate([at(2026, 12, 17, 7, 'home'), at(2026, 12, 17, 12, 'run'), at(2026, 12, 17, 18, 'home')], NOW);
  assert.equal(today.durationS, 5400);
  assert.deepEqual(today.mix, [{ modality: 'run', count: 1 }, { modality: 'home', count: 2 }]);
  assert.deepEqual(today.activities.map((a) => a.startAt.getHours()), [18, 12, 7]);
});

test('os meses começam fechados, menos quando só há meses', () => {
  assert.deepEqual(openAtFirst(byDate([at(2026, 12, 17), at(2026, 10, 1)], NOW)), ['today']);
  assert.deepEqual(openAtFirst(byDate([at(2026, 10, 1), at(2026, 9, 1)], NOW)), ['2026-9']);
  assert.deepEqual(openAtFirst([]), []);
});

test('cada esporte conta separado no dia', () => {
  const play = (h: number, id: 'futebol' | 'judo'): Activity => ({ ...at(2026, 12, 17, h, 'sport'), sport: { id, nums: {}, picks: {}, effort: null } });
  const [today] = byDate([play(7, 'futebol'), play(9, 'judo'), play(18, 'futebol')], NOW);
  assert.deepEqual(today.mix.map((m) => m.count).sort(), [1, 2]);
});
