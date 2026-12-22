/// <reference types="node" />
// Testes das fichas. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { closeSet, removeItem, sessionActivity, start } from './live.ts';
import {
  changeExercise, daysAgo, exercisesFrom, freeLetter, moveUp, newPlanExercise, planMeta, planSession, rotation, suggestedName, type Plan,
} from './plans.ts';

const NOW = new Date(2026, 11, 22, 19);
const done = (day: number, planId: string | null, ...sets: [string, number, number][]): Activity => ({
  id: `a${day}`, modality: 'gym', title: 'Treino', startAt: new Date(2026, 11, day, 23), durationS: 3600, calories: null, run: null, wod: null, moves: [], planId,
  sets: sets.map(([exercise, reps, weightKg]) => ({ exercise, reps, weightKg, record: false })),
});
const plan = (letter: string, ...names: string[]): Plan => ({ id: `id${letter}`, letter, name: `Treino ${letter}`, exercises: names.map(newPlanExercise) });
const [A, B, C] = [plan('A', 'Supino reto'), plan('B', 'Stiff'), plan('C', 'Remada baixa')];
const letters = (list: Plan[]) => list.map((p) => p.letter).join('');

test('a próxima é a que vem depois da última feita, e volta para a primeira', () => {
  assert.equal(letters(rotation([C, A, B], [])), 'ABC');
  assert.equal(letters(rotation([C, A, B], [done(20, 'idA')])), 'BCA');
  assert.equal(letters(rotation([A, B, C], [done(21, 'idC'), done(20, 'idA')])), 'ABC');
  assert.equal(letters(rotation([], [done(20, 'idA')])), '');
});

test('treino sem ficha ou de ficha apagada não muda a vez', () => {
  assert.equal(letters(rotation([A, B, C], [done(22, null), done(21, 'apagada'), done(20, 'idB')])), 'CAB');
});

test('letra livre: ocupa o buraco e acaba na G', () => {
  assert.equal(freeLetter([]), 'A');
  assert.equal(freeLetter([B, C]), 'A');
  assert.equal(freeLetter([A, C]), 'B');
  assert.equal(freeLetter('ABCDEFG'.split('').map((l) => plan(l))), null);
});

test('texto da pasta', () => {
  assert.equal(planMeta(A, [done(19, 'idA')], NOW, true), 'Próxima · 1 exercício · há 3 dias');
  assert.equal(planMeta(plan('B', 'Stiff', 'Leg press'), [], NOW), '2 exercícios · nova');
  assert.deepEqual([22, 21, 20].map((d) => daysAgo(new Date(2026, 11, d, 23), NOW)), ['hoje', 'ontem', 'há 2 dias']);
});

test('ficha a partir de um treino feito', () => {
  const list = exercisesFrom(done(20, null, ['Supino reto', 10, 40], ['Stiff', 12, 30], ['supino reto', 8, 45], ['Prancha', 0, 0]));
  assert.deepEqual(list, [{ name: 'Supino reto', sets: 2, reps: 10 }, { name: 'Stiff', sets: 1, reps: 12 }, { name: 'Prancha', sets: 1, reps: 1 }]);
  assert.equal(suggestedName(A.exercises), 'Peito');
  assert.equal(suggestedName([newPlanExercise('Inventado')]), '');
});

test('séries e repetições têm limite, e a ordem muda sem perder nada', () => {
  assert.deepEqual(changeExercise(A.exercises, 0, { sets: 0 })[0], { name: 'Supino reto', sets: 1, reps: 10 });
  assert.deepEqual(changeExercise(A.exercises, 0, { sets: 99, reps: 999 })[0], { name: 'Supino reto', sets: 12, reps: 100 });
  const list = ['x', 'y', 'z'].map(newPlanExercise);
  assert.equal(moveUp(list, 2).map((e) => e.name).join(''), 'xzy');
  assert.equal(moveUp(list, 0), list);
});

test('a ficha vira treino ao vivo: séries dela, carga da última vez, e o treino salvo aponta para ela', () => {
  const p: Plan = { ...A, exercises: [{ name: 'Supino reto', sets: 4, reps: 8 }] };
  const history = [done(20, null, ['Supino reto', 12, 42.5])];
  const s = planSession(p, 'm1', history);
  assert.deepEqual([s.items[0].target, s.items[0].reps, s.items[0].kg, s.planId], [4, 8, 42.5, 'idA']);
  const saved = sessionActivity(closeSet(start(s, NOW.getTime()), NOW.getTime() + 60_000), history);
  assert.deepEqual([saved.planId, saved.title], ['idA', 'Treino A']);
  assert.deepEqual([removeItem(s, 0).planId, removeItem(s, 0).title], [null, '']);
});
