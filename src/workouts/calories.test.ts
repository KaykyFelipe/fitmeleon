import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { burned, estimate, weightAt } from './calories.ts';

const activity = (more: Partial<Activity>): Activity => ({
  id: 'a', modality: 'gym', title: '', startAt: new Date(2026, 11, 20, 7), durationS: 3600, calories: null, run: null, sets: [], wod: null, moves: [], ...more,
});
const run = (kind: 'run' | 'walk' | 'ride' | 'hike' | 'trail', km: number) => activity({ modality: 'run', run: { kind, distanceM: km * 1000, elevationM: null } });

test('uma hora de musculação com 80 kg dá perto de 200 kcal, sem o repouso', () => {
  assert.equal(estimate(activity({}), 80), 200);
  assert.equal(estimate(activity({ durationS: 1800 }), 80), 100);
});

test('na corrida, na caminhada e na pedalada, a velocidade muda a conta', () => {
  assert.equal(estimate(run('run', 9.9), 100), 830);
  assert.ok(estimate(run('run', 12), 70) > estimate(run('run', 9), 70));
  assert.equal(estimate(run('walk', 5), 100), 280);
  assert.equal(estimate(run('ride', 20.8), 100), 700);
  assert.equal(estimate(run('hike', 3), 100), 430);
  // No meio de dois pontos da tabela, fica entre eles. Acima dela, vale a ponta; quase parada, desce até zero.
  const between = estimate(run('ride', 22.4), 100);
  assert.ok(between > 700 && between < 900);
  assert.equal(estimate(run('ride', 60), 100), 1580);
  assert.equal(estimate(run('walk', 1), 100), 50);
});

test('a gravada pelo app usa o gasto dela; nas antigas sai o repouso, e a caminhada volta para a distância e o ritmo médio', () => {
  const saved = (kind: 'run' | 'walk', more: { active?: number; met?: number }, distanceM = 260) => activity({ modality: 'run', durationS: 900, run: { kind, distanceM, elevationM: null, ...more } });
  assert.equal(estimate(saved('walk', { active: 0.6 }), 80), 12);
  assert.equal(estimate(saved('run', { met: 9 }, 2000), 80), 160);
  // Os 260 metros que davam 33 kcal.
  assert.equal(estimate(saved('walk', { met: 1.65 }), 80), 11);
});

test('sem distância, a corrida vale um ritmo tranquilo em vez de zero', () => {
  assert.equal(estimate(run('run', 0), 100), 750);
});

test('o peso é o da época do treino', () => {
  const log = [{ day: '2026-12-25', weightKg: 78 }, { day: '2026-12-01', weightKg: 80 }];
  assert.equal(weightAt(log, new Date(2026, 11, 20)), 80);
  assert.equal(weightAt(log, new Date(2026, 11, 25, 22)), 78);
  assert.equal(weightAt(log, new Date(2026, 10, 2)), 80);
  assert.equal(weightAt([], new Date()), null);
});

test('vale o informado, depois o relógio e só então a conta', () => {
  const log = [{ day: '2026-12-01', weightKg: 80 }];
  const watch = [{ startAt: new Date(2026, 11, 20, 7, 2), durationS: 3500, calories: 301.6 }];
  assert.deepEqual(burned(activity({ calories: 412 }), watch, log), { kcal: 412, estimated: false });
  assert.deepEqual(burned(activity({}), watch, log), { kcal: 302, estimated: false });
  assert.deepEqual(burned(activity({}), [], log), { kcal: 200, estimated: true });
});

test('sem peso ou sem tempo, não há número inventado', () => {
  assert.equal(burned(activity({}), [], []), null);
  assert.equal(burned(activity({ durationS: 0 }), [], [{ day: '2026-12-01', weightKg: 80 }]), null);
});
