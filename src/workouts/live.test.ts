/// <reference types="node" />
// Testes do treino ao vivo. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import {
  addItems, canDefer, changeRest, clockText, closeSet, defaultTitle, deferItem, doneSets, elapsedMs, endRest, finish, goTo, heaviest, idleMs, isRecord,
  lastSets, lastWorkout, logSets, missingSets, newSession, nextIndex, pause, pauseRest, platesFor, removeItem, resume, resumeRest, sessionActivity, setDial,
  setMinutes, setTarget, settleIdle, skipItem, start, undoSet, type LiveSession,
} from './live.ts';

const T0 = new Date(2026, 11, 22, 19, 0).getTime();
const min = (n: number) => T0 + n * 60_000;
const past = (day: number, ...sets: [string, number, number][]): Activity => ({
  id: `a${day}`, modality: 'gym', title: 'Treino', startAt: new Date(2026, 11, day, 18), durationS: 3600, calories: null, run: null, wod: null, moves: [],
  sets: sets.map(([exercise, reps, weightKg]) => ({ exercise, reps, weightKg, record: false })),
});
const history = [past(20, ['Supino reto', 10, 40], ['Supino reto', 8, 42.5], ['Rosca alternada', 12, 12]), past(15, ['Supino reto', 5, 50])];
const session = (names: string[], h: Activity[] = []) => start(addItems(newSession('m1'), names, h), T0);
/** Fecha uma série e pula o descanso. */
const set = (s: LiveSession, now: number) => endRest(closeSet(s, now));

test('exercício novo começa pela última vez', () => {
  const [bench, curl, stiff, other] = addItems(newSession('m1'), ['supino reto', 'Rosca alternada', 'Stiff', 'Inventado'], history).items;
  assert.deepEqual([bench.kg, bench.reps, bench.target, bench.step], [40, 10, 2, 2.5]);
  assert.deepEqual([curl.kg, curl.reps, curl.target], [12, 12, 1]);
  assert.deepEqual([stiff.kg, stiff.reps, stiff.target], [20, 10, 3]);
  assert.equal(other.target, 3);
  assert.deepEqual(heaviest(lastSets(history, 'Supino reto')), { reps: 8, kg: 42.5 });
});

test('a régua afina para não mudar a carga da pessoa', () => {
  const step = (kg: number) => addItems(newSession('m'), ['Remada baixa'], [past(20, ['Remada baixa', 10, kg])]).items[0];
  assert.deepEqual([step(35).step, step(12).step, step(12.5).step, step(13.5).step, step(7.25).step], [2.5, 1, 2.5, 0.5, 0.25]);
  assert.equal(step(33.33).kg, 33.33);
});

test('série fechada guarda as réguas, descansa e só depois avança', () => {
  let s = setTarget(session(['Supino reto', 'Stiff'], history), 0, 1);
  s = closeSet(setDial(s, { kg: 45, reps: 9 }), min(2));
  assert.deepEqual(s.items[0].done, [{ reps: 9, kg: 45 }]);
  assert.deepEqual([s.at, s.rest?.endsAt], [0, min(3)]);
  assert.equal(closeSet(s, min(2)), s, 'toque duplo não marca duas séries');
  s = endRest(s);
  assert.deepEqual([s.at, s.rest], [1, null]);
});

test('acaba quando não falta nada, mesmo fora de ordem', () => {
  let s = setTarget(setTarget(session(['Supino reto', 'Stiff']), 0, 1), 1, 1);
  s = set(goTo(s, 1), min(1));
  assert.equal(s.at, 0);
  s = closeSet(s, min(5));
  assert.deepEqual([s.phase, s.rest, nextIndex(s)], ['end', null, null]);
  // Voltar para uma série extra.
  s = closeSet(goTo(s, 0), min(6));
  assert.deepEqual([s.phase, s.items[0].target, doneSets(s)], ['end', 2, 3]);
});

test('desfazer, tirar e não perder série feita', () => {
  let s = set(session(['Supino reto', 'Stiff', 'Hack']), min(1));
  assert.equal(removeItem(s, 0), s);
  assert.equal(setTarget(s, 0, 0).items[0].target, 1);
  s = undoSet(s);
  assert.equal(doneSets(s), 0);
  assert.equal(finish(s), s, 'sem série não termina');
  s = removeItem(goTo(s, 2), 0);
  assert.deepEqual([s.items.map((i) => i.name), s.at], [['Stiff', 'Hack'], 1]);
  assert.equal(removeItem(removeItem(s, 0), 0).at, 0);
});

test('mexer no descanso vale para os próximos', () => {
  let s = changeRest(closeSet(session(['Stiff']), T0), 30, T0 + 10_000);
  assert.deepEqual([s.rest?.endsAt, s.restS], [T0 + 90_000, 90]);
  s = closeSet(endRest(s), min(5));
  assert.equal(s.rest?.endsAt, min(5) + 90_000);
  s = changeRest(changeRest(s, -600, min(6)), -600, min(6));
  assert.deepEqual([s.restS, s.rest?.endsAt], [15, min(6)]);
});

test('recorde: precisa bater todos os treinos e o próprio treino', () => {
  let s = session(['Supino reto', 'Stiff'], history);
  assert.equal(isRecord(s, 'Supino reto', 50, history), false);
  assert.equal(isRecord(s, 'supino reto', 52.5, history), true);
  assert.equal(isRecord(s, 'Stiff', 100, history), false);
  s = set(setDial(s, { kg: 52.5 }), min(1));
  assert.equal(isRecord(s, 'Supino reto', 52.5, history), false);
  assert.equal(isRecord(s, 'Supino reto', 55, history), true);
});

test('vira atividade com horário exato, recorde e só o que foi feito', () => {
  let s = session(['Supino reto', 'Tríceps na polia', 'Stiff'], history);
  s = set(setDial(s, { kg: 52.5, reps: 5 }), min(3));
  s = finish(set(goTo(s, 1), min(47)));
  const a = sessionActivity(s, history);
  assert.equal(a.title, 'Peito e tríceps');
  assert.deepEqual([a.startAt.getTime(), a.durationS, a.modality], [T0, 47 * 60, 'gym']);
  assert.deepEqual(a.sets.map((x) => [x.exercise, x.weightKg, x.record]), [['Supino reto', 52.5, true], ['Tríceps na polia', 5, false]]);
  assert.equal(sessionActivity({ ...s, title: ' Peito pesado ' }, history).title, 'Peito pesado');
  assert.equal(defaultTitle(session(['Inventado'])), 'Treino de musculação');
});

test('treino que passa da meia-noite começa no dia certo e tem limite', () => {
  const late = new Date(2026, 11, 22, 23, 50).getTime();
  const s = finish(set(start(addItems(newSession('m'), ['Stiff'], []), late), late + 20 * 60_000));
  assert.equal(sessionActivity(s, []).startAt.getTime(), late);
  assert.equal(sessionActivity({ ...s, lastAt: late + 3 * 86_400_000 }, []).durationS, 36_000);
});

test('repetir o último treino mantém a ordem', () => {
  assert.deepEqual(lastWorkout(history)?.names, ['Supino reto', 'Rosca alternada']);
  assert.equal(lastWorkout([]), null);
});

test('pausar para o relógio e a duração não conta o tempo parado', () => {
  let s = pause(set(session(['Stiff']), min(10)), min(12));
  assert.equal(elapsedMs(s, min(40)), 12 * 60_000);
  assert.equal(pause(s, min(20)), s, 'pausar de novo não muda nada');
  assert.equal(closeSet(s, min(20)), s, 'pausado não marca série');
  s = resume(s, min(42));
  assert.equal(elapsedMs(s, min(45)), 15 * 60_000);
  s = finish(set(s, min(50)));
  assert.equal(sessionActivity(s, []).durationS, 20 * 60);
  // Pausa depois da última série não encurta o treino.
  s = resume(pause({ ...s, phase: 'live' }, min(51)), min(90));
  assert.equal(sessionActivity(finish(s), []).durationS, 20 * 60);
});

test('pausar o treino no descanso congela os dois', () => {
  let s = pause(closeSet(session(['Stiff']), T0), T0 + 20_000);
  assert.equal(s.rest?.left, 40_000);
  s = resume(s, min(30));
  assert.deepEqual([s.rest?.endsAt, s.rest?.left], [min(30) + 40_000, null]);
});

test('pausar só o descanso: 15 segundos ainda valem e o treino segue contando', () => {
  let s = pauseRest(closeSet(session(['Stiff']), T0), T0 + 20_000);
  s = changeRest(s, 15, min(5));
  assert.deepEqual([s.rest?.left, s.restS, elapsedMs(s, min(5))], [55_000, 75, 5 * 60_000]);
  s = resumeRest(s, min(6));
  assert.deepEqual([s.rest?.endsAt, s.rest?.left], [min(6) + 55_000, null]);
});

test('esqueceu de pausar: dá para descontar o tempo parado', () => {
  const s = set(session(['Stiff']), min(5));
  assert.equal(idleMs(s, min(50)), 45 * 60_000);
  assert.equal(idleMs(pause(s, min(6)), min(50)), 0);
  const less = settleIdle(s, true, min(50));
  assert.deepEqual([elapsedMs(less, min(50)), idleMs(less, min(50))], [5 * 60_000, 0]);
  assert.equal(elapsedMs(settleIdle(s, false, min(50)), min(50)), 50 * 60_000);
});

test('pular: segue para o próximo, guarda o que foi feito e dá para voltar', () => {
  let s = skipItem(set(session(['Supino reto', 'Stiff']), min(1)), min(2));
  assert.deepEqual([s.at, s.items[0].skipped, doneSets(s)], [1, true, 1]);
  assert.equal(nextIndex(goTo(s, 0)), 0, 'voltar desfaz o pulo');
  s = skipItem(s, min(3));
  assert.equal(s.phase, 'end', 'nada falta e há série feita');
  const none = skipItem(session(['Stiff']), min(1));
  assert.deepEqual([none.phase, nextIndex(none)], ['list', null]);
});

test('deixar para o final muda só a ordem', () => {
  let s = set(session(['Supino reto', 'Stiff', 'Hack']), min(1));
  s = deferItem(s, min(2));
  assert.deepEqual([s.items.map((i) => i.name), s.at, s.items[2].done.length], [['Stiff', 'Hack', 'Supino reto'], 0, 1]);
  // Do último da fila, volta para o primeiro que falta.
  s = deferItem(goTo(s, 2), min(3));
  assert.deepEqual([s.items[2].name, s.at], ['Supino reto', 0]);
  const only = session(['Stiff']);
  assert.equal(canDefer(only), false);
  assert.equal(deferItem(only, min(1)), only);
});

test('já fiz: as séries que faltam vêm da última vez e entram junto das marcadas', () => {
  let s = session(['Supino reto', 'Stiff'], history);
  assert.deepEqual(missingSets(s, history), [{ reps: 10, kg: 40 }, { reps: 8, kg: 42.5 }]);
  s = set(s, min(1));
  assert.deepEqual(missingSets(s, history), [{ reps: 8, kg: 42.5 }]);
  s = logSets(s, [{ reps: 8, kg: 45 }, { reps: 6, kg: 45 }], min(2));
  assert.deepEqual([s.items[0].done.length, s.items[0].target, s.at, s.rest], [3, 3, 1, null]);
  assert.equal(logSets(goTo(s, 1), [{ reps: 10, kg: 20 }], min(3)).phase, 'end');
});

test('duração corrigida: aumentar começa o treino mais cedo, e série nova desfaz', () => {
  const s = finish(set(session(['Stiff']), min(30)));
  const more = sessionActivity(setMinutes(s, 45), []);
  assert.deepEqual([more.durationS, more.startAt.getTime()], [45 * 60, min(-15)]);
  const less = sessionActivity(setMinutes(s, 20), []);
  assert.deepEqual([less.durationS, less.startAt.getTime()], [20 * 60, T0]);
  assert.equal(closeSet(goTo(setMinutes(s, 45), 0), min(31)).minutes, null);
});

test('anilhas e relógio', () => {
  assert.deepEqual(platesFor(65), { plates: [20, 2.5], left: 0 });
  assert.deepEqual(platesFor(20), { plates: [], left: 0 });
  assert.deepEqual(platesFor(15), { plates: [], left: 0 });
  assert.deepEqual(platesFor(41), { plates: [10], left: 0.5 });
  assert.equal(platesFor(100).plates.length, 2);
  assert.deepEqual([clockText(757_000), clockText(3_757_000), clockText(-5)], ['12:37', '1:02:37', '0:00']);
});
