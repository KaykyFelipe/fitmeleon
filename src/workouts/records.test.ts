import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { recordsOf } from './records.ts';

const workout = (id: string, day: number, sets: [string, number, number][]): Activity => ({
  id, modality: 'gym', title: '', startAt: new Date(2026, 11, day, 7), durationS: 3600, calories: null, run: null, wod: null, moves: [],
  sets: sets.map(([exercise, weightKg, reps]) => ({ exercise, weightKg, reps, record: false })),
});

test('carga maior que todas é recorde, com quanto subiu', () => {
  const now = workout('b', 20, [['Supino reto', 60, 10], ['Supino reto', 62.5, 8]]);
  assert.deepEqual(recordsOf(now, [now, workout('a', 10, [['Supino reto', 60, 10]])]), [{ exercise: 'Supino reto', kind: 'load', weightKg: 62.5, reps: 8, gain: 2.5 }]);
});

test('mais repetições com a mesma carga também é', () => {
  const now = workout('b', 20, [['Supino reto', 60, 10], ['Supino reto', 60, 12]]);
  assert.deepEqual(recordsOf(now, [workout('a', 10, [['Supino reto', 60, 9]])]), [{ exercise: 'Supino reto', kind: 'reps', weightKg: 60, reps: 12, gain: 3 }]);
});

test('série leve e longa não passa de quem já fez o mesmo com mais peso', () => {
  const now = workout('b', 20, [['Supino reto', 40, 12]]);
  assert.deepEqual(recordsOf(now, [workout('a', 10, [['Supino reto', 60, 12], ['Supino reto', 40, 8]])]), []);
});

test('o mesmo exercício pode bater os dois, e sai um de cada', () => {
  const now = workout('b', 20, [['Supino reto', 65, 5], ['Supino reto', 60, 12], ['Supino reto', 50, 20]]);
  assert.deepEqual(recordsOf(now, [workout('a', 10, [['Supino reto', 60, 10]])]).map((r) => [r.kind, r.weightKg]), [['load', 65], ['reps', 60]]);
});

test('sem carga, como na barra fixa, vale a série mais longa', () => {
  const now = workout('b', 20, [['Barra fixa', 0, 12]]);
  assert.deepEqual(recordsOf(now, [workout('a', 10, [['Barra fixa', 0, 9]])]), [{ exercise: 'Barra fixa', kind: 'reps', weightKg: 0, reps: 12, gain: 3 }]);
  // Quem nunca pôs carga e pôs agora não tem marca de carga para bater.
  assert.deepEqual(recordsOf(workout('c', 21, [['Barra fixa', 10, 5]]), [workout('a', 10, [['Barra fixa', 0, 9]])]), []);
});

test('a primeira vez não conta, nem o que veio depois', () => {
  const now = workout('b', 20, [['Supino reto', 60, 10]]);
  assert.deepEqual(recordsOf(now, [now]), []);
  assert.deepEqual(recordsOf(now, [workout('z', 25, [['Supino reto', 50, 8]])]), []);
});
