/// <reference types="node" />
// Testes da escolha de exercícios. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { EQUIPMENT, findExercise } from './catalog.ts';
import { choices, equipmentFor } from './choose.ts';

const did = (...names: string[]): Activity => ({
  id: 'x', modality: 'gym', title: '', startAt: new Date(2026, 11, 22, 8), durationS: 3600, calories: null, run: null, wod: null, moves: [],
  sets: names.map((exercise) => ({ exercise, reps: 10, weightKg: 20, record: false })),
});

test('escolher: as variações de um exercício ficam em um cartão só', () => {
  const list = choices('gym', { muscle: 'triceps' }, []);
  assert.ok(list.every((c) => c.names.every((n) => findExercise(n)?.primary === 'triceps')));
  assert.deepEqual(list.find((c) => c.first === 'Tríceps na polia')?.names, ['Tríceps na polia', 'Tríceps coice']);
  const all = list.flatMap((c) => c.names);
  assert.equal(new Set(all).size, all.length);
});

test('escolher: o cartão mostra a variação procurada, ou a que a pessoa usa', () => {
  assert.equal(choices('gym', { muscle: 'triceps', equipment: 'Halteres' }, [])[0].first, 'Tríceps coice');
  assert.equal(choices('gym', { text: 'coice' }, [])[0].first, 'Tríceps coice');
  assert.equal(choices('gym', { muscle: 'chest' }, [did('Supino na máquina')])[0].first, 'Supino na máquina');
});

test('escolher: sem filtro, o que a pessoa já usou vem antes, até o que ela inventou', () => {
  const list = choices('gym', {}, [did('Supino do João', 'Leg press')]);
  assert.deepEqual(list.slice(0, 2).map((c) => c.first), ['Supino do João', 'Leg press']);
  assert.equal(findExercise(choices('moves', {}, [])[0].first)?.kind, 'functional');
});

test('escolher: só aparecem os equipamentos que o músculo tem', () => {
  assert.deepEqual(equipmentFor('gym', 'back', EQUIPMENT), ['Barra', 'Halteres', 'Polia', 'Máquina', 'Peso do corpo']);
  assert.ok(!equipmentFor('gym', 'glutes', EQUIPMENT).includes('Polia'));
});
