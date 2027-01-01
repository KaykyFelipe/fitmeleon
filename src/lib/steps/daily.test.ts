import assert from 'node:assert/strict';
import { test } from 'node:test';

import { caloriesDuring, dayRange, liveSteps, phoneKeeps, readAgain } from './daily.ts';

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

test('os passos andam com o sensor e não voltam quando o registro chega atrasado', () => {
  const first = readAgain(null, 1000, 0);
  assert.equal(liveSteps(first, 12), 1012);
  // O registro ainda não tem os 12 passos.
  const late = readAgain(first, 1000, 12);
  assert.equal(liveSteps(late, 15), 1015);
  // Chegou, com mais 30 que faltavam de antes: vale ele, e o sensor continua dali.
  const caught = readAgain(late, 1045, 15);
  assert.equal(liveSteps(caught, 15), 1045);
  assert.equal(liveSteps(caught, 20), 1050);
});
