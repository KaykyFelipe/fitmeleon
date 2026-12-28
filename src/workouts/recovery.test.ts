/// <reference types="node" />
// Testes de "O que treinar". Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { MUSCLE_IDS } from './muscles.ts';
import { detailText, nextReady, reasonText, recoveryOf, timeText, toTrain, type Recoveries } from './recovery.ts';

const now = new Date(2026, 11, 28, 20);
/** Um treino que terminou há `hours` horas. */
const act = (hours: number, patch: Partial<Activity>): Activity => ({
  id: `h${hours}`, modality: 'gym', title: '', startAt: new Date(now.getTime() - (hours + 1) * 3_600_000), durationS: 3600, calories: null, run: null, sets: [], wod: null, moves: [], ...patch,
});
const sets = (exercise: string, n: number) => Array.from({ length: n }, () => ({ exercise, reps: 10, weightKg: 20, record: false }));
const gym = (hours: number, exercise: string, n: number) => act(hours, { sets: sets(exercise, n) });
const run = (hours: number, distanceM: number, kind?: 'walk' | 'ride') => act(hours, { modality: 'run', run: { kind, distanceM, elevationM: null } });
const state = (list: Activity[], muscle: (typeof MUSCLE_IDS)[number]) => recoveryOf(list, now).get(muscle)?.state;

test('peito pesado: vermelho, amarelo, azul e, uma semana depois, verde', () => {
  const at = (hours: number) => state([gym(hours, 'Supino reto', 12)], 'chest');
  assert.equal(at(1), 'tired');
  assert.equal(at(35), 'tired');
  assert.equal(at(37), 'recovering');
  assert.equal(at(71), 'recovering');
  assert.equal(at(73), 'ready');
  assert.equal(at(7 * 24 - 1), 'ready');
  assert.equal(at(7 * 24 + 1), 'weak');
});

test('músculo pequeno descansa antes do grande no mesmo treino', () => {
  const list = [act(50, { sets: [...sets('Supino reto', 6), ...sets('Tríceps na polia', 6)] })];
  assert.equal(state(list, 'chest'), 'recovering');
  assert.equal(state(list, 'triceps'), 'ready');
});

test('pouco trabalho pede pouco descanso, e uma série de ajudante não conta', () => {
  assert.equal(recoveryOf([gym(1, 'Supino reto', 3)], now).get('chest')?.restH, 36);
  assert.equal(recoveryOf([gym(1, 'Supino reto', 12)], now).get('chest')?.restH, 72);
  assert.equal(state([gym(1, 'Supino reto', 1)], 'triceps'), 'weak');
});

test('treinar de novo antes da hora soma o que faltava, sem passar do descanso cheio', () => {
  const chest = recoveryOf([gym(2, 'Supino reto', 3), gym(50, 'Supino reto', 12)], now).get('chest');
  // No fim do treino leve ainda faltavam 24 h, e ele pede mais 36 h.
  assert.equal(chest?.restH, 60);
  assert.equal(chest?.state, 'tired');
  assert.equal(recoveryOf([gym(1, 'Supino reto', 12), gym(3, 'Supino reto', 12)], now).get('chest')?.restH, 72);
});

test('corrida cansa as pernas; caminhada e bicicleta, bem menos', () => {
  assert.equal(state([run(5, 10_000)], 'quads'), 'tired');
  assert.equal(state([run(5, 10_000)], 'chest'), 'weak');
  const rest = (kind?: 'walk' | 'ride') => recoveryOf([run(1, 10_000, kind)], now).get('quads')!.restH;
  assert.ok(rest('walk') < rest() / 2 && rest('ride') < rest() / 2);
});

test('sem treino, todos ficam verdes; treino no futuro não conta', () => {
  for (const list of [[], [gym(-30, 'Supino reto', 12)]]) {
    const all = recoveryOf(list, now);
    assert.equal(all.size, MUSCLE_IDS.length);
    assert.ok([...all.values()].every((r) => r.state === 'weak' && r.lastAt === null && r.leftH === 0));
  }
});

test('o que treinar: três músculos, sem nenhum que ainda descansa', () => {
  assert.deepEqual(toTrain(recoveryOf([], now)), ['quads', 'back', 'chest']);
  const list = [gym(5, 'Agachamento livre', 12), gym(5, 'Remada curvada', 12), gym(9 * 24, 'Supino reto', 12)];
  const all = recoveryOf(list, now);
  const picks = toTrain(all);
  assert.equal(picks.length, 3);
  assert.ok(picks.includes('chest'));
  assert.ok(picks.every((m) => ['weak', 'ready'].includes(all.get(m)!.state)));
  assert.ok(!picks.includes('quads') && !picks.includes('back'));
});

test('o que treinar: o que está em falta vem antes do que só descansou', () => {
  // Tudo treinado há 4 dias, menos o peito (há 9) e o bíceps (há 8).
  const daysAgo = (n: number) => new Date(now.getTime() - n * 86_400_000);
  const all: Recoveries = new Map(MUSCLE_IDS.map((m) => [m, { state: 'ready', lastAt: daysAgo(4), restH: 48, leftH: 0 }]));
  all.set('biceps', { state: 'weak', lastAt: daysAgo(8), restH: 48, leftH: 0 });
  all.set('chest', { state: 'weak', lastAt: daysAgo(9), restH: 72, leftH: 0 });
  assert.deepEqual(toTrain(all).slice(0, 2), ['chest', 'biceps']);
});

test('tudo descansando: nada para treinar, e diz quem fica pronto primeiro', () => {
  const all = new Map(MUSCLE_IDS.map((m, i) => [m, { state: 'tired' as const, lastAt: now, restH: 48, leftH: 40 - i }]));
  assert.deepEqual(toTrain(all), []);
  assert.equal(nextReady(all), 'calves');
  assert.equal(nextReady(recoveryOf([], now)), null);
});

test('textos', () => {
  const plain = (text: string) => text.replaceAll('\u00a0', ' ');
  assert.equal(timeText(0.4), 'menos de 1 h');
  assert.equal(timeText(8.2), '8\u00a0h');
  assert.equal(timeText(23.8), '1\u00a0dia');
  assert.equal(plain(timeText(36)), '1 dia e 12 h');
  assert.equal(plain(timeText(72)), '3 dias');
  const text = (hours: number) => {
    const r = recoveryOf([gym(hours, 'Supino reto', 12)], now).get('chest')!;
    return [reasonText(r, now), plain(detailText(r, now))];
  };
  assert.equal(text(2)[1], 'Treinou hoje. Descanso de 3 dias, faltam 2 dias e 22 h.');
  assert.deepEqual(text(4 * 24), ['Já descansou, último treino há 4 dias', 'Treinou há 4 dias. Já descansou e pode treinar.']);
  assert.deepEqual(text(9 * 24), ['Sem treino há 9 dias', 'Sem treino há 9 dias. Pode treinar.']);
  const never = recoveryOf([], now).get('chest')!;
  assert.deepEqual([reasonText(never, now), detailText(never, now)], ['Ainda não treinou', 'Ainda não aparece em nenhum treino seu. Pode treinar.']);
});
