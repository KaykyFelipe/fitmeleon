/// <reference types="node" />
// Testes das fichas. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { formProblem, toActivity } from './form.ts';
import { addItems, markAll, moveItem, removeItem, sessionActivity, start, toggleRow, type LiveSession } from './live.ts';
import {
  changeExercise, daysAgo, exercisesFrom, exerciseText, freeLetter, moveUp, newPlanExercise, ofSport, planChanges, planForm, planMeta, planSession, rotation, setTotal, stepMeters,
  suggestedName, updatedExercises, type Plan,
} from './plans.ts';

const NOW = new Date(2026, 11, 22, 19);
const done = (day: number, planId: string | null, ...sets: [string, number, number][]): Activity => ({
  id: `a${day}`, modality: 'gym', title: 'Treino', startAt: new Date(2026, 11, day, 23), durationS: 3600, calories: null, run: null, wod: null, moves: [], planId,
  sets: sets.map(([exercise, reps, weightKg]) => ({ exercise, reps, weightKg, record: false })),
});
const plan = (letter: string, ...names: string[]): Plan => ({
  id: `id${letter}`, modality: 'gym', letter, name: `Treino ${letter}`, exercises: names.map((n) => newPlanExercise(n)), format: null, rounds: null,
});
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
  assert.equal(planMeta(A, [done(19, 'idA')], NOW), '1 exercício · há 3 dias');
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
  const list = ['x', 'y', 'z'].map((n) => newPlanExercise(n));
  assert.equal(moveUp(list, 2).map((e) => e.name).join(''), 'xzy');
  assert.equal(moveUp(list, 0), list);
});

test('a ficha vira treino ao vivo: séries dela, números da última vez, e o treino salvo aponta para ela', () => {
  const p: Plan = { ...A, exercises: [{ name: 'Supino reto', sets: 4, reps: 8 }] };
  const history = [done(20, null, ['Supino reto', 12, 42.5])];
  const s = planSession(p, 'm1', history);
  assert.deepEqual([s.items[0].sets.length, s.items[0].sets[3], s.planId], [4, { reps: 12, kg: 42.5, done: false }, 'idA']);
  assert.equal(planSession(p, 'm1', []).items[0].sets[0].reps, 8, 'na primeira vez, valem as repetições da ficha');
  const saved = sessionActivity(toggleRow(start(s, NOW.getTime()), 0, 0, NOW.getTime() + 60_000), history);
  assert.deepEqual([saved.planId, saved.title], ['idA', 'Treino A']);
  assert.deepEqual([removeItem(s, 0).planId, removeItem(s, 0).title], [null, '']);
});

const wod: Plan = { ...A, id: 'w1', modality: 'crossfit', name: '21-15-9', format: 'For Time', exercises: [{ name: 'Thruster', sets: 1, reps: 45 }, { name: 'Remo', sets: 1, reps: 0 }] };
const home: Plan = { ...A, id: 'h1', modality: 'home', name: 'Antes do banho', rounds: 5, exercises: [{ name: 'Flexão', sets: 1, reps: 10 }] };
const long: Plan = { ...A, id: 'r1', modality: 'run', name: 'Longão', exercises: [{ name: 'Ritmo leve', sets: 1, reps: 1, meters: 12_000 }] };

test('cada tipo de treino conta a ficha do seu jeito', () => {
  assert.equal(planMeta(wod, [], NOW), '2 movimentos · For Time · nova');
  assert.equal(planMeta({ ...wod, format: 'Outro' }, [], NOW), '2 movimentos · nova');
  assert.equal(planMeta(home, [{ ...done(21, 'h1'), modality: 'home' }], NOW), '5 rounds · 1 exercício · ontem');
  assert.equal(planMeta(long, [], NOW), '12 km · ritmo leve');
  assert.equal(planMeta({ ...long, exercises: [newPlanExercise('Aquecimento', 'run'), newPlanExercise('Tiro', 'run')] }, [], NOW), '3,4 km · 2 partes');
  assert.deepEqual([exerciseText('gym', { name: '', sets: 4, reps: 10 }), exerciseText('crossfit', wod.exercises[0]), exerciseText('crossfit', wod.exercises[1])], ['4 × 10', '45 repetições', '']);
  assert.deepEqual([exerciseText('run', newPlanExercise('Tiro', 'run')), exerciseText('run', long.exercises[0])], ['6 × 400 m', '12 km']);
});

test('os sete lugares são de cada tipo', () => {
  const all = [...'ABCDEFG'.split('').map((l) => plan(l)), wod];
  assert.equal(freeLetter(ofSport(all, 'gym')), null);
  assert.equal(freeLetter(ofSport(all, 'crossfit')), 'B');
  assert.equal(freeLetter(ofSport(all, 'run')), 'A');
});

test('a ficha de WOD ou de casa vira um registro preenchido, com as repetições do treino inteiro', () => {
  const form = { ...planForm(home, 'm1', NOW), minutes: '25' };
  assert.equal(formProblem(form), null);
  const saved = toActivity(form, [], NOW);
  assert.deepEqual([saved.title, saved.planId, saved.rounds, saved.moves], ['Antes do banho', 'h1', 5, [{ name: 'Flexão', reps: 50 }]]);
  const w = toActivity({ ...planForm(wod, 'm2', NOW), minutes: '13' }, [], NOW);
  assert.deepEqual([w.wod?.format, w.rounds, w.moves], ['For Time', null, [{ name: 'Thruster', reps: 45 }, { name: 'Remo', reps: null }]]);
  assert.deepEqual(planForm({ ...wod, format: 'AMRAP' }, 'm3', NOW).moves.map((m) => m.reps), ['', '']);
});

test('fim do treino: o que mudou em relação à ficha', () => {
  const abc = plan('A', 'Supino reto', 'Stiff', 'Remada baixa');
  const names = (list: { name: string }[]) => list.map((e) => e.name.split(' ')[0]).join(' ');
  const all = { order: true, added: true };
  let s: LiveSession = start(planSession(abc, 'm1', []), 0);
  assert.deepEqual(planChanges(abc, s), { order: false, added: [], left: [] });

  // Adicionado só conta se foi feito, com as séries e as repetições de hoje.
  s = addItems(s, ['Rosca alternada', 'Hack'], []);
  assert.deepEqual(planChanges(abc, s).added, []);
  s = moveItem(toggleRow(toggleRow(s, 3, 0, 1), 3, 1, 2), 3, 1, 3);
  assert.deepEqual(planChanges(abc, s), { order: false, added: [{ name: 'Rosca alternada', sets: 2, reps: 10 }], left: [] });
  assert.equal(names(updatedExercises(abc, s, all)), 'Supino Rosca Stiff Remada');

  // Ordem e exercício novo podem ser aceitos separados. As séries e as repetições da ficha não mudam.
  s = moveItem(s, 3, 0, 4);
  assert.equal(planChanges(abc, s).order, true);
  assert.equal(names(updatedExercises(abc, s, all)), 'Remada Supino Rosca Stiff');
  assert.equal(names(updatedExercises(abc, s, { order: true, added: false })), 'Remada Supino Stiff');
  assert.equal(names(updatedExercises(abc, s, { order: false, added: true })), 'Supino Rosca Stiff Remada');
  assert.deepEqual(updatedExercises(abc, s, all)[0], { name: 'Remada baixa', sets: 3, reps: 10 });
});

test('fim do treino: tirar hoje não tira da ficha, e ela não passa do limite', () => {
  const abc = plan('A', 'Supino reto', 'Stiff', 'Remada baixa');
  const s = removeItem(start(planSession(abc, 'm1', []), 0), 1);
  assert.equal(planChanges(abc, s).order, false);
  const swapped = moveItem(s, 1, 0, 1);
  assert.deepEqual(updatedExercises(abc, swapped, { order: true, added: true }).map((e) => e.name), ['Remada baixa', 'Supino reto', 'Stiff']);
  // Novo no fim do treino vai para o fim da ficha, mesmo com o último dela tirado hoje.
  const last = markAll(addItems(removeItem(start(planSession(abc, 'm1', []), 0), 2), ['Hack'], []), 2, 1);
  assert.deepEqual(updatedExercises(abc, last, { order: true, added: true }).map((e) => e.name), ['Supino reto', 'Stiff', 'Remada baixa', 'Hack']);
  // O mesmo exercício duas vezes na ficha é um lugar para cada.
  const twice = plan('A', 'Supino reto', 'Stiff', 'Supino reto');
  assert.equal(planChanges(twice, start(planSession(twice, 'm1', []), 0)).order, false);
  const full = plan('A', ...Array.from({ length: 19 }, (_, i) => `Exercício ${i}`));
  let big = addItems(start(planSession(full, 'm1', []), 0), ['Hack', 'Stiff'], []);
  big = markAll(markAll(big, 19, 1), 20, 2);
  assert.deepEqual([planChanges(full, big).added.map((e) => e.name), planChanges(full, big).left], [['Hack'], ['Stiff']]);
  assert.equal(updatedExercises(full, big, { order: true, added: true }).length, 20);
});

test('distância anda de 100 em 100 m até 1 km e depois de meio em meio', () => {
  const step = (meters: number, up: boolean) => stepMeters([{ name: 'Tiro', sets: 1, reps: 1, meters }], 0, up)[0].meters;
  assert.deepEqual([step(400, true), step(1000, true), step(1000, false), step(1500, false), step(100, false), step(50_000, true)], [500, 1500, 900, 1000, 100, 50_000]);
  assert.equal(setTotal(wod.exercises, 0, -3)[0].reps, 0);
  assert.equal(suggestedName(long.exercises, 'run'), 'Corrida de 12 km');
});
