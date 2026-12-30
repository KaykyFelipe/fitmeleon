import assert from 'node:assert/strict';
import { test } from 'node:test';

import { caloriesDuring, dayRange, phoneKeeps } from './daily.ts';

const at = (h: number, m = 0) => new Date(2026, 11, 25, h, m);
const lift = { startAt: at(18), durationS: 3600 };

test('o dia vai da meia-noite até agora, ou até a meia-noite seguinte se já passou', () => {
  const now = at(15, 30);
  assert.deepEqual(dayRange(at(9), now), { from: new Date(2026, 11, 25), to: now });
  assert.deepEqual(dayRange(new Date(2026, 11, 23, 9), now), { from: new Date(2026, 11, 23), to: new Date(2026, 11, 24) });
});

test('o contador do aparelho só vale para os dias que ele guarda', () => {
  const now = at(10);
  assert.equal(phoneKeeps(new Date(2026, 11, 25), now, 7), true);
  assert.equal(phoneKeeps(new Date(2026, 11, 19), now, 7), true);
  assert.equal(phoneKeeps(new Date(2026, 11, 18), now, 7), false);
});

test('as calorias são as do que foi gravado durante o treino', () => {
  assert.equal(caloriesDuring(lift, []), null);
  assert.equal(caloriesDuring(lift, [{ startAt: at(18, 3), durationS: 3300, calories: 312.4 }]), 312);
  // aquecimento na esteira e musculação, em dois registros
  assert.equal(caloriesDuring(lift, [{ startAt: at(18), durationS: 600, calories: 80 }, { startAt: at(18, 12), durationS: 2800, calories: 240 }]), 320);
});

test('o mesmo treino gravado por dois apps conta uma vez', () => {
  const twice = [{ startAt: at(18), durationS: 3600, calories: 300 }, { startAt: at(18, 1), durationS: 3500, calories: 290 }];
  assert.equal(caloriesDuring(lift, twice), 300);
});

test('de uma gravação bem mais longa que o treino, entra só a parte dele', () => {
  const short = { startAt: at(18, 20), durationS: 360 };
  assert.equal(caloriesDuring(short, [{ startAt: at(18), durationS: 3600, calories: 300 }]), 30);
});

test('a caminhada até a academia e o treino da manhã ficam de fora', () => {
  assert.equal(caloriesDuring(lift, [{ startAt: at(17, 30), durationS: 2400, calories: 120 }]), null);
  assert.equal(caloriesDuring(lift, [{ startAt: at(7), durationS: 3600, calories: 400 }]), null);
});
