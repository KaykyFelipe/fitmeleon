/// <reference types="node" />
// Testes do treino na Ilha Dinâmica. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { applyTap, islandWorkout, type WorkoutTap } from './island.ts';
import { addDrop, addItems, joinBlocks, newSession, pause, setRow, start, startCardio, toggleRow, type LiveSession } from './live.ts';

const T0 = new Date(2027, 0, 2, 19, 0).getTime();
const at = (s: number) => T0 + s * 1000;
const session = (...names: string[]) => start(addItems(newSession('m1'), names, []), T0);
const show = (s: LiveSession, now = T0) => islandWorkout(s, 'ana', 0, now, () => null)!;
const tap = (t: Record<string, unknown>) => ({ n: 1, owner: 'ana', at: at(60), id: 'm1', ...t }) as WorkoutTap;
const lines = (s: LiveSession) => show(s).steps.map((x) => `${x.name} ${x.line}${x.rests ? ' +' : ''}`);
const first = { what: 'done', item: 0, row: 0, name: 'Supino reto' };

test('a ilha recebe as séries que faltam na ordem e onde há descanso', () => {
  const s = session('Supino reto', 'Stiff');
  assert.deepEqual(lines(s), ['Supino reto Série 1/3 +', 'Supino reto Série 2/3 +', 'Supino reto Série 3/3 +', 'Stiff Série 1/3 +', 'Stiff Série 2/3 +', 'Stiff Série 3/3']);
  assert.deepEqual(lines(toggleRow(s, 0, 0, T0)).slice(0, 2), ['Supino reto Série 2/3 +', 'Supino reto Série 3/3 +']);
});

test('no bi-set e no drop-set a próxima vem sem descanso', () => {
  const pair = joinBlocks(session('Supino reto', 'Stiff'), 1, 0, T0);
  assert.deepEqual(lines(pair).slice(0, 3), ['Supino reto Série 1/3', 'Stiff Série 1/3 +', 'Supino reto Série 2/3']);
  const drop = addDrop(session('Supino reto'), 0, 2, T0);
  assert.deepEqual(lines(drop).slice(2), ['Supino reto Série 3/3', 'Supino reto Drop-set da série 3']);
});

test('sem treino começado, ou já no resumo, a ilha some; com tudo feito, fica vazia', () => {
  assert.equal(islandWorkout(newSession('m1'), 'ana', 0, T0, () => null), null);
  assert.equal(islandWorkout({ ...session('Stiff'), phase: 'end' }, 'ana', 0, T0, () => null), null);
  const all = [0, 1, 2].reduce((s, row) => toggleRow(s, 0, row, T0), session('Stiff'));
  assert.deepEqual(show(all).steps, []);
});

test('o descanso só aparece enquanto falta, e o relógio desconta a pausa', () => {
  const s = toggleRow({ ...session('Supino reto'), pausedMs: 5000 }, 0, 0, T0);
  assert.deepEqual(show(s, at(10)).rest, { from: T0, to: at(60) });
  assert.equal(show(s, at(61)).rest, null);
  assert.equal(show(s).clock, at(5));
  const paused = pause(s, at(10));
  assert.equal(show(paused, at(99)).pausedAt, at(10));
  assert.equal(show(paused, at(99)).rest, null);
  assert.equal(show(paused, at(99)).steps.length, 2);
});

test('confirmar na ilha marca a série com os números de lá e começa o descanso na hora do toque', () => {
  const s = applyTap(session('Supino reto'), tap({ ...first, kg: 30, reps: 8 }));
  assert.deepEqual({ ...s.items[0].sets[0] }, { kg: 30, reps: 8, done: true, own: true });
  // Primeira vez no exercício: as séries de baixo acompanham, como na tabela.
  assert.equal(s.items[0].sets[1].kg, 30);
  assert.equal(s.lastAt, at(60));
  assert.equal(s.rest?.endsAt, at(120));
});

test('o mesmo toque duas vezes não desmarca nem muda nada', () => {
  const done = tap({ ...first, kg: 20, reps: 10 });
  const once = applyTap(session('Supino reto'), done);
  assert.equal(applyTap(once, done), once);
  assert.equal(applyTap(once, tap({ ...first, what: 'set', kg: 90, reps: 1 })), once);
});

test('toque de outro treino, de linha que não existe ou de exercício trocado não faz nada', () => {
  const s = session('Supino reto');
  const done = { ...first, kg: 20, reps: 10 };
  for (const t of [{ ...done, id: 'm2' }, { ...done, row: 9 }, { ...done, item: 4 }, { ...done, name: 'Stiff' }]) assert.equal(applyTap(s, tap(t)), s);
});

test('mudar só os números não marca a série', () => {
  const s = applyTap(session('Supino reto'), tap({ ...first, what: 'set', kg: 22.5, reps: 10 }));
  assert.deepEqual([s.items[0].sets[0].kg, s.items[0].sets[0].done, s.rest], [22.5, false, null]);
  assert.equal(show(setRow(s, 0, 1, { kg: 25 })).steps[1].own, true);
});

test('mais 15 segundos, pular o descanso e continuar o treino pausado', () => {
  const s = toggleRow(session('Supino reto'), 0, 0, at(50));
  assert.equal(applyTap(s, tap({ what: 'rest', by: 15 })).rest?.endsAt, at(125));
  assert.equal(applyTap(s, tap({ what: 'skip' })).rest, null);
  const back = applyTap(pause(s, at(55)), tap({ what: 'resume' }));
  assert.deepEqual([back.pausedAt, back.pausedMs], [null, 5000]);
});

test('o cardio começa e termina pela ilha, com o tempo que correu', () => {
  const s = session('Esteira');
  assert.deepEqual(show(s).steps[0].cardio, { ms: 0, since: null, held: false });
  const going = applyTap(s, tap({ what: 'start', item: 0 }));
  assert.deepEqual(show(going, at(70)).steps[0].cardio, { ms: 0, since: at(60), held: false });
  assert.deepEqual(going, startCardio(s, 0, at(60)));
  const name = s.items[0].name;
  const over = applyTap(going, tap({ what: 'done', item: 0, row: 0, name, kg: 0, reps: 1, at: at(360) }));
  assert.deepEqual([over.items[0].sets[0].done, over.items[0].cardio?.ms], [true, 300_000]);
});
