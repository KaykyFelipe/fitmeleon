/// <reference types="node" />
// Testes do dia da aba Treinos. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import type { PlanModality } from '@/theme';
import { burned } from './calories.ts';
import { dayDiscs, dayName, daysBetween } from './day.ts';

const NOW = new Date(2026, 11, 22, 19);
const at = (day: number, month = 11, year = 2026) => new Date(year, month, day, 7);
const workout = (startAt: Date, more: Partial<Activity> = {}): Activity => ({
  id: String(startAt.getTime()), modality: 'gym', title: '', startAt, durationS: 3000, calories: null, run: null, sets: [], wod: null, moves: [], ...more,
});
const load = (kg: number) => [{ exercise: 'Supino reto', reps: 10, weightKg: kg, record: false }];
const show = (list: Activity[], modality: PlanModality, day = NOW) => dayDiscs(list, modality, day).map((d) => `${d.label} ${d.value} ${d.unit}`.trim());

test('nome do dia: três com palavra, depois a data', () => {
  assert.deepEqual([22, 21, 20, 19].map((d) => dayName(at(d), NOW)), ['Hoje', 'Ontem', 'Anteontem', '19/12']);
  assert.equal(dayName(at(5, 0), NOW), '05/01');
  assert.equal(dayName(at(31, 11, 2025), new Date(2026, 0, 3)), '31/12/25');
  assert.equal(daysBetween(at(30, 10), NOW), 22);
});

test('dia sem treino mostra zero no que o app mede e nada no que ele não sabe', () => {
  assert.deepEqual(show([], 'gym'), ['Calorias null kcal', 'Carga 0 kg', 'Tempo 0 min']);
  assert.deepEqual(show([], 'run'), ['Calorias null kcal', 'Distância 0 km', 'Ritmo null /km']);
  assert.deepEqual([show([], 'crossfit')[2], show([], 'home')[1]], ['Repetições 0 reps', 'Rounds 0 rounds']);
  assert.ok(dayDiscs([], 'gym', NOW).every((d) => d.share === 0));
});

test('musculação: soma os treinos do dia, em quilos ou toneladas', () => {
  assert.deepEqual(show([workout(at(22), { sets: load(60), calories: 300 })], 'gym'), ['Calorias 300 kcal', 'Carga 600 kg', 'Tempo 50 min']);
  assert.deepEqual(show([workout(at(22), { sets: load(80) }), workout(at(22), { sets: load(75) })], 'gym'), ['Calorias null kcal', 'Carga 1,6 t', 'Tempo 1h40']);
});

test('corrida: ritmo de todas as corridas do dia juntas', () => {
  const run = (day: number, distanceM: number, durationS: number) => workout(at(day), { modality: 'run', durationS, run: { distanceM, elevationM: null } });
  assert.deepEqual(show([run(22, 8200, 2632)], 'run').slice(1), ['Distância 8,2 km', 'Ritmo 5:21 /km']);
  // Correu mais rápido que o dia anterior: é o melhor ritmo dos 30 dias.
  assert.equal(dayDiscs([run(22, 5000, 1500), run(21, 5000, 1800)], 'run', NOW)[2].share, 1);
  assert.ok(dayDiscs([run(22, 5000, 1800), run(21, 5000, 1500)], 'run', NOW)[2].share < 1);
});

test('pedalada: dia só dela mostra velocidade; com treino a pé, os quilômetros não se misturam', () => {
  const go = (day: number, kind: 'run' | 'ride', distanceM: number) => workout(at(day), { modality: 'run', durationS: 3600, run: { kind, distanceM, elevationM: null } });
  assert.deepEqual(show([go(22, 'ride', 24_500)], 'run').slice(1), ['Distância 24,5 km', 'Velocidade 24,5 km/h']);
  assert.deepEqual(show([go(22, 'ride', 24_500), go(22, 'run', 10_000)], 'run').slice(1), ['Distância 10 km', 'Ritmo 6:00 /km']);
  assert.equal(dayDiscs([go(22, 'ride', 10_000), go(21, 'ride', 20_000), go(20, 'run', 40_000)], 'run', NOW)[1].share, 0.5);
});

test('crossfit soma repetições; casa mostra os rounds só quando a pessoa contou', () => {
  const wod = workout(at(22), { modality: 'crossfit', durationS: 760, moves: [{ name: 'Thruster', reps: 45 }, { name: 'Barra fixa', reps: 45 }] });
  assert.deepEqual(show([wod], 'crossfit'), ['Calorias null kcal', 'Tempo 13 min', 'Repetições 90 reps']);
  assert.deepEqual(show([workout(at(22), { modality: 'home', rounds: 5 })], 'home')[1], 'Rounds 5 rounds');
  assert.deepEqual(show([workout(at(22), { modality: 'home' })], 'home')[1], 'Rounds null rounds');
});

test('os tracinhos comparam com o melhor dia dos últimos 30', () => {
  const list = [workout(at(22), { sets: load(50) }), workout(at(10), { sets: load(100) }), workout(at(1, 10), { sets: load(500) })];
  assert.equal(dayDiscs(list, 'gym', NOW)[1].share, 0.5);
  assert.equal(dayDiscs(list, 'gym', at(10))[1].share, 1);
});

/** Uma hora de musculação com 80 kg dá 280 kcal na conta aproximada. */
const HOUR = 3600;
const calories = (list: Activity[], entries = [{ day: '2026-12-01', weightKg: 80 }]) => dayDiscs(list, 'gym', NOW, (a) => burned(a, [], entries))[0];

test('calorias: sem número informado, entra a conta aproximada, e o mostrador avisa com ≈', () => {
  assert.deepEqual(calories([workout(at(22), { durationS: HOUR })]), { label: 'Calorias', value: '≈ 280', unit: 'kcal', share: 1, estimated: true });
});

test('calorias: o que a pessoa informou ganha da conta e não leva o ≈', () => {
  assert.deepEqual(calories([workout(at(22), { durationS: HOUR, calories: 300 })]), { label: 'Calorias', value: '300', unit: 'kcal', share: 1, estimated: false });
});

test('calorias: se um dos treinos do dia é aproximado, a soma também é', () => {
  const day = calories([workout(at(22), { durationS: HOUR, calories: 300 }), workout(at(22), { durationS: HOUR })]);
  assert.deepEqual([day.value, day.estimated], ['≈ 580', true]);
});

test('calorias: sem peso registrado ou sem treino, continua o traço', () => {
  assert.deepEqual([calories([workout(at(22), { durationS: HOUR })], []).value, calories([]).value], [null, null]);
});

test('calorias: os tracinhos comparam também os dias aproximados', () => {
  assert.equal(calories([workout(at(22), { durationS: HOUR }), workout(at(21), { durationS: 2 * HOUR })]).share, 0.5);
});
