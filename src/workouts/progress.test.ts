/// <reference types="node" />
// Testes da evolução. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { bestPoint, bestSet, exerciseId, metricsOf, oneRm, planProgress, pointsOf, scaleOf, trained } from './progress.ts';

const done = (day: number, ...sets: [string, number, number][]): Activity => ({
  id: `a${day}`, modality: 'gym', title: 'Treino', startAt: new Date(2026, 11, day, 19), durationS: 3600, calories: null, run: null, wod: null, moves: [],
  sets: sets.map(([exercise, reps, weightKg]) => ({ exercise, reps, weightKg, record: false })),
});
const of = (list: Activity[], name: string) => trained(list).find((t) => t.id === exerciseId(name))?.sessions ?? [];

test('junta o mesmo exercício escrito de outro jeito e põe as sessões em ordem de data', () => {
  const list = [done(9, ['supino  RETO', 10, 40], ['Stiff', 10, 50], ['Supino reto', 8, 42.5]), done(16, ['Meu exercício', 12, 10]), done(2, ['Supino reto', 10, 37.5])];
  assert.deepEqual(trained(list).map((t) => t.name), ['Meu exercício', 'Supino reto', 'Stiff']);
  assert.deepEqual(of(list, 'Supino reto').map((s) => [s.id, s.sets.length]), [['a2', 1], ['a9', 2]]);
  assert.equal(exerciseId('Meu  Exercício'), 'meu-exercicio');
  assert.deepEqual(trained([]), []);
});

test('1RM estimado usa Epley e só vale até 12 repetições', () => {
  assert.equal(oneRm({ weightKg: 60, reps: 10 }), 80);
  assert.equal(oneRm({ weightKg: 42.5, reps: 8 }), 54);
  assert.equal(oneRm({ weightKg: 100, reps: 1 }), 100);
  assert.equal(oneRm({ weightKg: 40, reps: 13 }), null);
  assert.equal(oneRm({ weightKg: 0, reps: 10 }), null);
});

test('cada medida tira o seu número do treino', () => {
  const s = of([done(9, ['Supino reto', 12, 40], ['Supino reto', 3, 45], ['Supino reto', 10, 40])], 'Supino reto');
  assert.deepEqual((['load', 'oneRm', 'volume', 'reps', 'total'] as const).map((m) => pointsOf(m, s)[0].value), [45, 56, 1015, 12, 25]);
  assert.equal(bestSet('load', s[0])?.reps, 3);
  assert.equal(bestSet('oneRm', s[0])?.reps, 12);
  assert.equal(bestSet('volume', s[0]), null);
});

test('recorde é passar de tudo o que veio antes; a primeira vez e o empate não contam', () => {
  const list = [40, 42.5, 41, 42.5, 45].map((kg, i) => done(i + 1, ['Supino reto', 10, kg]));
  const points = pointsOf('load', of(list, 'Supino reto'));
  assert.deepEqual(points.map((p) => p.record), [false, true, false, false, true]);
  assert.equal(bestPoint(points.slice(0, 4))?.session.id, 'a2');
  assert.equal(bestPoint([]), undefined);
});

test('sem carga, mede repetições; treino sem número fica fora do gráfico', () => {
  assert.deepEqual(metricsOf(of([done(1, ['Barra fixa', 8, 0])], 'Barra fixa')), ['reps', 'total']);
  const mixed = of([done(1, ['Barra fixa', 8, 0]), done(2, ['Barra fixa', 20, 5])], 'Barra fixa');
  assert.deepEqual(metricsOf(mixed), ['load', 'volume']);
  assert.equal(pointsOf('load', mixed).length, 1);
  assert.deepEqual(metricsOf([]), []);
});

test('as linhas do gráfico são números redondos e contêm todos os pontos', () => {
  assert.deepEqual(scaleOf([28, 42.5]), [20, 30, 40, 50]);
  assert.deepEqual(scaleOf([40, 42.5]), [40, 42, 44]);
  assert.deepEqual(scaleOf([40, 40]), [35, 40, 45]);
  assert.deepEqual(scaleOf([4, 9], true), [0, 5, 10]);
  assert.deepEqual(scaleOf([9, 9], true), [8, 9, 10]);
  for (const v of [[4, 9], [1, 2], [8, 8], [12, 57]]) assert.ok(scaleOf(v, true).every(Number.isInteger), String(v));
  for (const v of [[0.5, 0.7], [1, 1], [3, 300], [1650, 1275], [57, 36, 39.5], [8, 9]]) {
    const lines = scaleOf(v);
    assert.ok(lines[0] >= 0 && lines[0] <= Math.min(...v) && lines[lines.length - 1] >= Math.max(...v), String(v));
    assert.ok(lines.length >= 3 && lines.length <= 5, `${v}: ${lines}`);
  }
});

const plan = { id: 'ficha', exercises: [{ name: 'Supino reto' }, { name: 'Barra fixa' }, { name: 'Stiff' }, { name: 'supino  reto' }] };
const withPlan = (a: Activity, planId: string | null = 'ficha'): Activity => ({ ...a, planId });

test('evolução da ficha: só os treinos dela, do mais antigo ao mais novo, com a mudança do primeiro ao último', () => {
  const p = planProgress(plan, [
    withPlan(done(16, ['Supino reto', 10, 50], ['Supino reto', 8, 55], ['Barra fixa', 9, 0])),
    withPlan(done(12, ['Supino reto', 10, 90]), 'outra'),
    withPlan(done(9, ['Supino reto', 10, 42.5])),
    withPlan(done(2, ['Supino reto', 10, 40], ['Barra fixa', 6, 0])),
  ]);
  assert.deepEqual(p.workouts.map((w) => [w.id, w.value]), [['a2', 400], ['a9', 425], ['a16', 940]]);
  assert.equal(p.unit, 'kg');
  assert.equal(p.change, 135);
  // Exercício repetido na ficha conta uma vez, e o que nunca foi feito não aparece.
  assert.deepEqual(p.exercises, [{ name: 'Supino reto', unit: 'kg', from: 40, to: 55 }, { name: 'Barra fixa', unit: 'rep.', from: 6, to: 9 }]);
});

test('evolução da ficha: no máximo seis treinos, e sem carga conta repetições', () => {
  const list = [1, 2, 3, 4, 5, 6, 7, 8].map((d) => withPlan(done(d, ['Barra fixa', d, 0])));
  const p = planProgress(plan, list);
  assert.deepEqual(p.workouts.map((w) => w.value), [3, 4, 5, 6, 7, 8]);
  assert.equal(p.unit, 'rep.');
  assert.equal(p.change, 167);
});

test('evolução da ficha: com um treino ou nenhum não há o que comparar', () => {
  const one = planProgress(plan, [withPlan(done(5, ['Stiff', 10, 30]))]);
  assert.equal(one.change, null);
  assert.deepEqual(one.exercises, [{ name: 'Stiff', unit: 'kg', from: null, to: 30 }]);
  assert.deepEqual(planProgress(plan, []), { workouts: [], unit: 'kg', change: null, exercises: [] });
});
