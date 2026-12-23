/// <reference types="node" />
// Testes do treino ao vivo. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import {
  addItems, addRow, allSets, canDefer, changeRest, clockText, defaultTitle, deferItem, doneSets, elapsedMs, endRest, finish, goTo, heaviest, idleMs, isRecord,
  lastSets, lastWorkout, liveVolume, madeSets, markAll, moveItem, newSession, nextIndex, pause, pauseRest, platesFor, removeItem, removeRow, resume, resumeRest,
  sessionActivity, setMinutes, setRest, setRow, settleIdle, skipItem, start, toggleRow, upgradeItem, type LiveSession,
} from './live.ts';

const T0 = new Date(2026, 11, 22, 19, 0).getTime();
const min = (n: number) => T0 + n * 60_000;
const past = (day: number, ...sets: [string, number, number][]): Activity => ({
  id: `a${day}`, modality: 'gym', title: 'Treino', startAt: new Date(2026, 11, day, 18), durationS: 3600, calories: null, run: null, wod: null, moves: [],
  sets: sets.map(([exercise, reps, weightKg]) => ({ exercise, reps, weightKg, record: false })),
});
const history = [past(20, ['Supino reto', 10, 40], ['Supino reto', 8, 42.5], ['Rosca alternada', 12, 12]), past(15, ['Supino reto', 5, 50])];
const session = (names: string[], h: Activity[] = []) => start(addItems(newSession('m1'), names, h), T0);
/** Marca a próxima série do exercício `i` e pula o descanso. */
const set = (s: LiveSession, now: number, i = nextIndex(s) ?? 0) => endRest(toggleRow(s, i, s.items[i].sets.findIndex((r) => !r.done), now));
/** Deixa cada exercício com uma série só. */
const single = (s: LiveSession): LiveSession => ({ ...s, items: s.items.map((i) => ({ ...i, sets: i.sets.slice(0, 1) })) });

test('cada linha começa pela mesma série da última vez', () => {
  const [bench, curl, stiff, other] = addItems(newSession('m1'), ['supino reto', 'Rosca alternada', 'Stiff', 'Inventado'], history).items;
  assert.deepEqual(bench.sets, [{ reps: 10, kg: 40, done: false }, { reps: 8, kg: 42.5, done: false }]);
  assert.deepEqual([bench.step, bench.fresh, curl.sets.length, curl.step], [2.5, false, 1, 1]);
  assert.deepEqual([stiff.sets.length, stiff.sets[2], stiff.fresh], [3, { reps: 10, kg: 20, done: false }, true]);
  assert.equal(other.sets.length, 3);
  assert.deepEqual(heaviest(lastSets(history, 'Supino reto')), { reps: 8, kg: 42.5 });
});

test('o passo do teclado diminui para caber na carga da pessoa', () => {
  const item = (kg: number) => addItems(newSession('m'), ['Remada baixa'], [past(20, ['Remada baixa', 10, kg])]).items[0];
  assert.deepEqual([35, 12, 12.5, 13.5, 7.25].map((kg) => item(kg).step), [2.5, 1, 2.5, 0.5, 0.25]);
  assert.deepEqual([item(33.33).sets[0].kg, item(33.33).step], [33.33, 0.25]);
});

test('mudar uma linha: na primeira vez as de baixo acompanham, menos as feitas e as que a pessoa já mudou', () => {
  let s = addRow(session(['Stiff']), 0);
  s = setRow(setRow(s, 0, 2, { kg: 50 }), 0, 0, { kg: 30, reps: 12 });
  assert.deepEqual(s.items[0].sets.map((r) => [r.kg, r.reps]), [[30, 12], [30, 12], [50, 10], [50, 10]]);
  const known = setRow(session(['Supino reto'], history), 0, 0, { kg: 45 });
  assert.deepEqual(known.items[0].sets.map((r) => r.kg), [45, 42.5], 'com histórico, cada linha é a dela');
  const limits = setRow(known, 0, 0, { kg: 9999, reps: 0 }).items[0].sets[0];
  assert.deepEqual([limits.kg, limits.reps], [500, 1]);
  assert.equal(setRow(s, 0, 9, { kg: 1 }), s);
});

test('marcar guarda os números, começa o descanso e aceita qualquer ordem; tocar de novo desmarca', () => {
  let s = session(['Supino reto', 'Stiff'], history);
  s = toggleRow(setRow(s, 0, 1, { kg: 45, reps: 9 }), 0, 1, min(2));
  assert.deepEqual(madeSets(s.items[0]).map((r) => [r.kg, r.reps]), [[45, 9]]);
  assert.deepEqual([s.rest?.endsAt, s.lastAt, nextIndex(s), liveVolume(s)], [min(3), min(2), 0, 405]);
  s = toggleRow(s, 0, 1, min(2));
  assert.deepEqual([doneSets(s), s.rest, s.items[0].sets[1].kg], [0, null, 45]);
});

test('a última série do treino não tem descanso, e uma extra reabre o exercício', () => {
  let s = single(session(['Supino reto', 'Stiff']));
  s = set(s, min(1), 1);
  assert.equal(nextIndex(s), 0);
  s = toggleRow(s, 0, 0, min(5));
  assert.deepEqual([s.phase, s.rest, nextIndex(s)], ['live', null, null]);
  s = addRow(s, 0);
  assert.deepEqual([nextIndex(s), s.items[0].sets.length, allSets(s)], [0, 2, 3]);
  assert.equal(finish(s).phase, 'end');
});

test('tirar linha e exercício sem perder série feita', () => {
  let s = set(session(['Supino reto', 'Stiff', 'Hack']), min(1));
  assert.equal(removeItem(s, 0), s);
  s = removeRow(removeRow(s, 0), 0);
  assert.equal(removeRow(s, 0).items[0].sets.length, 1, 'a linha feita fica');
  s = toggleRow(s, 0, 0, min(2));
  assert.equal(finish(s), s, 'sem série não termina');
  s = removeItem(goTo(s, 2), 0);
  assert.deepEqual([s.items.map((i) => i.name), s.at], [['Stiff', 'Hack'], 1]);
  assert.equal(removeItem(removeItem(s, 0), 0).at, 0);
  let full = s;
  for (let i = 0; i < 20; i++) full = addRow(full, 0);
  assert.equal(full.items[0].sets.length, 12);
});

test('treino aberto na versão anterior continua com as séries feitas', () => {
  const old = { name: 'Stiff', target: 3, done: [{ reps: 9, kg: 30 }], kg: 32.5, reps: 8, step: 2.5 };
  const item = upgradeItem(old);
  assert.deepEqual(item.sets, [{ reps: 9, kg: 30, done: true }, { reps: 8, kg: 32.5, done: false }, { reps: 8, kg: 32.5, done: false }]);
  assert.equal(upgradeItem(item), item);
});

test('mexer no descanso vale para os próximos', () => {
  let s = changeRest(toggleRow(session(['Stiff']), 0, 0, T0), 30, T0 + 10_000);
  assert.deepEqual([s.rest?.endsAt, s.restS], [T0 + 90_000, 90]);
  s = toggleRow(endRest(s), 0, 1, min(5));
  assert.equal(s.rest?.endsAt, min(5) + 90_000);
  s = changeRest(changeRest(s, -600, min(6)), -600, min(6));
  assert.deepEqual([s.restS, s.rest?.endsAt], [15, min(6)]);
  assert.deepEqual([setRest(s, 120).restS, setRest(s, 5).restS], [120, 15]);
});

test('recorde: precisa bater todos os treinos e o próprio treino', () => {
  let s = session(['Supino reto', 'Stiff'], history);
  assert.equal(isRecord(s, 'Supino reto', 50, history), false);
  assert.equal(isRecord(s, 'supino reto', 52.5, history), true);
  assert.equal(isRecord(s, 'Stiff', 100, history), false);
  s = set(setRow(s, 0, 0, { kg: 52.5 }), min(1));
  assert.equal(isRecord(s, 'Supino reto', 52.5, history), false);
  assert.equal(isRecord(s, 'Supino reto', 55, history), true);
});

test('vira atividade com horário exato, recorde e só o que foi feito', () => {
  let s = session(['Supino reto', 'Tríceps na polia', 'Stiff'], history);
  s = set(setRow(s, 0, 0, { kg: 52.5, reps: 5 }), min(3));
  s = finish(set(s, min(47), 1));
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
  assert.equal(toggleRow(s, 0, 1, min(20)), s, 'pausado não marca série');
  s = resume(s, min(42));
  assert.equal(elapsedMs(s, min(45)), 15 * 60_000);
  s = finish(set(s, min(50)));
  assert.equal(sessionActivity(s, []).durationS, 20 * 60);
  // Pausa depois da última série não encurta o treino.
  s = resume(pause({ ...s, phase: 'live' }, min(51)), min(90));
  assert.equal(sessionActivity(finish(s), []).durationS, 20 * 60);
});

test('pausar o treino no descanso congela os dois', () => {
  let s = pause(toggleRow(session(['Stiff']), 0, 0, T0), T0 + 20_000);
  assert.equal(s.rest?.left, 40_000);
  s = resume(s, min(30));
  assert.deepEqual([s.rest?.endsAt, s.rest?.left], [min(30) + 40_000, null]);
});

test('pausar só o descanso: 15 segundos ainda valem e o treino segue contando', () => {
  let s = pauseRest(toggleRow(session(['Stiff']), 0, 0, T0), T0 + 20_000);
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
  let s = skipItem(set(session(['Supino reto', 'Stiff']), min(1)), 0, min(2));
  assert.deepEqual([nextIndex(s), s.items[0].skipped, doneSets(s), allSets(s)], [1, true, 1, 4]);
  assert.equal(nextIndex(goTo(s, 0)), 0, 'voltar desfaz o pulo');
  assert.equal(toggleRow(s, 0, 1, min(3)).items[0].skipped, false, 'marcar também');
  s = skipItem(s, 1, min(3));
  assert.deepEqual([nextIndex(s), s.phase], [null, 'live']);
  assert.equal(skipItem(s, 1, min(4)), s);
});

test('deixar para o final muda só a ordem', () => {
  let s = set(session(['Supino reto', 'Stiff', 'Hack']), min(1));
  s = deferItem(s, 0, min(2));
  assert.deepEqual([s.items.map((i) => i.name), nextIndex(s), madeSets(s.items[2]).length], [['Stiff', 'Hack', 'Supino reto'], 0, 1]);
  // Do último da fila, volta para o primeiro que falta.
  s = deferItem(goTo(s, 2), 2, min(3));
  assert.deepEqual([s.items[2].name, nextIndex(s)], ['Supino reto', 0]);
  const only = session(['Stiff']);
  assert.equal(canDefer(only, 0), false);
  assert.equal(deferItem(only, 0, min(1)), only);
});

test('mudar de lugar: a vez acompanha o que a pessoa quis dizer', () => {
  const names = (s: LiveSession) => s.items.map((i) => i.name[0]).join('');
  const now = (s: LiveSession) => s.items[nextIndex(s) ?? 0].name[0];
  const s = set(session(['A', 'B', 'C', 'D']), min(1));
  // O da vez desce: quem ficou no lugar dele assume, e a série feita vai junto.
  const down = moveItem(s, 0, 2, min(2));
  assert.deepEqual([names(down), now(down), madeSets(down.items[2]).length, down.activeAt], ['BCAD', 'B', 1, min(2)]);
  // Outro sobe para cima do da vez: a pessoa quer fazer ele agora.
  assert.deepEqual([names(moveItem(s, 2, 0, 0)), now(moveItem(s, 2, 0, 0))], ['CABD', 'C']);
  // Mexer nos que vêm depois não muda a vez, nem quando ela não está no alto.
  assert.deepEqual([names(moveItem(s, 3, 1, 0)), now(moveItem(s, 3, 1, 0))], ['ADBC', 'A']);
  const third = goTo(s, 2);
  assert.deepEqual([names(moveItem(third, 0, 3, 0)), now(moveItem(third, 0, 3, 0))], ['BCDA', 'C']);
  assert.deepEqual([names(moveItem(third, 2, 0, 0)), now(moveItem(third, 2, 0, 0))], ['CABD', 'C']);
  // Pulado que sobe continua pulado.
  const skipped = moveItem(skipItem(s, 1, 0), 1, 0, 0);
  assert.deepEqual([names(skipped), now(skipped), skipped.items[0].skipped], ['BACD', 'A', true]);
  for (const [from, to] of [[1, 1], [0, 9], [-1, 0]]) assert.equal(moveItem(s, from, to, 0), s);
});

test('já fiz: marca de uma vez as séries que faltam, com os números das linhas', () => {
  let s = set(session(['Supino reto', 'Stiff'], history), min(1));
  s = markAll(setRow(s, 0, 1, { kg: 45, reps: 6 }), 0, min(2));
  assert.deepEqual([madeSets(s.items[0]).map((r) => [r.kg, r.reps]), nextIndex(s), s.rest], [[[40, 10], [45, 6]], 1, null]);
  assert.equal(markAll(s, 0, min(3)), s);
});

test('duração corrigida: aumentar começa o treino mais cedo, e série nova desfaz', () => {
  const s = finish(set(session(['Stiff']), min(30)));
  const more = sessionActivity(setMinutes(s, 45), []);
  assert.deepEqual([more.durationS, more.startAt.getTime()], [45 * 60, min(-15)]);
  const less = sessionActivity(setMinutes(s, 20), []);
  assert.deepEqual([less.durationS, less.startAt.getTime()], [20 * 60, T0]);
  assert.equal(set(setMinutes(s, 45), min(31)).minutes, null);
});

test('anilhas e relógio', () => {
  assert.deepEqual(platesFor(65), { plates: [20, 2.5], left: 0 });
  assert.deepEqual(platesFor(20), { plates: [], left: 0 });
  assert.deepEqual(platesFor(15), { plates: [], left: 0 });
  assert.deepEqual(platesFor(41), { plates: [10], left: 0.5 });
  assert.equal(platesFor(100).plates.length, 2);
  assert.deepEqual([clockText(757_000), clockText(3_757_000), clockText(-5)], ['12:37', '1:02:37', '0:00']);
});
