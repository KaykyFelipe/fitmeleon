import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { activityLine } from './describe.ts';
import { averagePace, endRun, isFastestKm, isLongest, newRun, rateText, rateUnit, record, runActivity, type Fix } from './run.ts';
import { footMeters, kindOf, RUN_KIND_ORDER, RUN_KINDS, toKind, type RunKind } from './run-kinds.ts';

const T0 = new Date(2026, 11, 23, 6, 18).getTime();
const steady = (seconds: number, speed: number): Fix[] =>
  Array.from({ length: seconds }, (_, i) => ({ lat: -23.5 + (i * speed) / 111_195, lng: -46.6, at: T0 + (i + 1) * 1000, accuracy: 5, speed }));
const play = (kind: RunKind, seconds: number, speed: number) => record(newRun('a', T0, true, kind), steady(seconds, speed)).session;
const act = (kind: RunKind | undefined, distanceM: number, splits: number[] = []) =>
  ({ modality: 'run', title: '', startAt: new Date(T0), durationS: 1800, calories: null, run: { kind, distanceM, elevationM: null, splits }, sets: [], moves: [], wod: null }) as unknown as Activity;

test('todo tipo aparece na escolha, uma vez só', () => {
  assert.deepEqual([...RUN_KIND_ORDER].sort(), Object.keys(RUN_KINDS).sort());
});

test('o que não tem tipo é corrida: as gravadas antes da escolha', () => {
  assert.equal(toKind(undefined), 'run');
  assert.equal(toKind('patins'), 'run');
  assert.equal(toKind('walk'), 'walk');
  assert.equal(kindOf(act(undefined, 5000)), 'run');
});

test('a atividade leva o tipo e o nome dele', () => {
  const title = (kind: RunKind) => runActivity(endRun(play(kind, 200, 3), T0 + 200_000)).title;
  assert.equal(title('run'), 'Corrida de quarta');
  assert.equal(title('walk'), 'Caminhada de quarta');
  assert.equal(title('trail'), 'Corrida em trilha de quarta');
  assert.equal(runActivity(play('ride', 200, 7)).run?.kind, 'ride');
});

test('descida de bicicleta conta; a mesma velocidade a pé é salto do GPS', () => {
  assert.ok(Math.abs(play('ride', 101, 16).distanceM - 1600) < 6);
  assert.equal(play('run', 101, 16).distanceM, 0);
});

test('a pé mostra ritmo; de bicicleta, velocidade', () => {
  assert.equal(rateText('run', 345), '5:45');
  assert.equal(rateUnit('run'), '/km');
  assert.equal(rateText('ride', averagePace(play('ride', 601, 6), T0 + 601_000)), '21,6');
  assert.equal(rateUnit('ride'), 'km/h');
  assert.equal(rateText('ride', null), '--');
  assert.match(activityLine(act('ride', 12_000)), /24,0 km\/h/);
  assert.match(activityLine(act('walk', 3000)), /10'00"\/km/);
});

test('recorde compara só com o mesmo tipo', () => {
  const history = [act('ride', 40_000, [150, 160]), act('run', 5000, [330, 340])];
  assert.equal(isLongest('run', 6000, history), true, 'a pedalada de 40 km não tira o recorde da corrida');
  assert.equal(isLongest('walk', 6000, history), false, 'a primeira caminhada não é recorde');
  assert.equal(isFastestKm('run', [320], history), true);
  assert.equal(isFastestKm('walk', [320], history), false);
});

test('quilômetros a pé: a pedalada não entra', () => {
  assert.equal(footMeters(act('hike', 4000)), 4000);
  assert.equal(footMeters(act('ride', 4000)), 0);
  assert.equal(footMeters({ run: null } as Activity), 0);
});
