/// <reference types="node" />
// Testes do treino ao vivo. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import {
  addDrop, addItems, addRound, addRow, allSets, canDefer, changeRest, clockText, cutAt, defaultTitle, deferItem, doneSets, dropSpots, elapsedMs, endRest, finish, goTo, heaviest, idleMs, isRecord, joinBlocks,
  lastSets, lastWorkout, liveVolume, madeSets, markAll, moveBlock, replaceItem, canReplace, newSession, nextIndex, pastRows, pause, pauseRest, platesFor, removeCut, removeItem, removeRow, repeatWorkout, restChoices, restoreCut, resume, resumeRest,
  rowsInOrder,  sessionActivity, setMinutes, setRest, setRow, settleIdle, skipGo, skipItem, splitItem, start, toggleRow, turn, upgradeItem, type LiveSession,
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
/** Exclui a linha `row` do exercício `i`. */
const cut = (s: LiveSession, i: number, row: number) => removeCut(s, cutAt(s, { item: i, row })!, T0);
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

test('a tabela da ficha mostra a última vez de cada série, e só as repetições do que ainda não foi feito', () => {
  assert.deepEqual(pastRows({ sets: 3, reps: 10 }, lastSets(history, 'supino reto')), [
    { series: 1, drop: false, kg: 40, reps: 10 }, { series: 2, drop: false, kg: 42.5, reps: 8 }, { series: 3, drop: false, kg: null, reps: 10 },
  ]);
  assert.deepEqual(pastRows({ sets: 1, reps: 12 }, []), [{ series: 1, drop: false, kg: null, reps: 12 }]);
  // Fez uma série a mais do que a ficha pede, com a carga baixando na última.
  assert.deepEqual(pastRows({ sets: 1, reps: 10 }, [{ kg: 20, reps: 10 }, { kg: 20, reps: 8 }, { kg: 15, reps: 6, drop: true }]).map((r) => [r.series, r.drop, r.kg]), [[1, false, 20], [2, false, 20], [2, true, 15]]);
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
  assert.equal(finish(s, T0).phase, 'end');
});

test('tirar linha e exercício sem perder série feita', () => {
  let s = set(session(['Supino reto', 'Stiff', 'Hack']), min(1));
  assert.equal(removeItem(s, 0), s);
  s = removeRow(removeRow(s, 0), 0);
  assert.equal(removeRow(s, 0).items[0].sets.length, 1, 'a linha feita fica');
  s = toggleRow(s, 0, 0, min(2));
  assert.equal(finish(s, T0), s, 'sem série não termina');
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
  s = finish(set(s, min(47), 1), T0);
  const a = sessionActivity(s, history);
  assert.equal(a.title, 'Peito e tríceps');
  assert.deepEqual([a.startAt.getTime(), a.durationS, a.modality], [T0, 47 * 60, 'gym']);
  assert.deepEqual(a.sets.map((x) => [x.exercise, x.weightKg, x.record]), [['Supino reto', 52.5, true], ['Tríceps na polia', 5, false]]);
  assert.equal(sessionActivity({ ...s, title: ' Peito pesado ' }, history).title, 'Peito pesado');
  assert.equal(defaultTitle(session(['Inventado'])), 'Treino de musculação');
});

test('treino que passa da meia-noite começa no dia certo e tem limite', () => {
  const late = new Date(2026, 11, 22, 23, 50).getTime();
  const s = finish(set(start(addItems(newSession('m'), ['Stiff'], []), late), late + 20 * 60_000), T0);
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
  s = finish(set(s, min(50)), T0);
  assert.equal(sessionActivity(s, []).durationS, 20 * 60);
  // Pausa depois da última série não encurta o treino.
  s = resume(pause({ ...s, phase: 'live' }, min(51)), min(90));
  assert.equal(sessionActivity(finish(s, T0), []).durationS, 20 * 60);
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
  const down = moveBlock(s, 0, 2, min(2));
  assert.deepEqual([names(down), now(down), madeSets(down.items[2]).length, down.activeAt], ['BCAD', 'B', 1, min(2)]);
  // Outro sobe para cima do da vez: a pessoa quer fazer ele agora.
  assert.deepEqual([names(moveBlock(s, 2, 0, 0)), now(moveBlock(s, 2, 0, 0))], ['CABD', 'C']);
  // Mexer nos que vêm depois não muda a vez, nem quando ela não está no alto.
  assert.deepEqual([names(moveBlock(s, 3, 1, 0)), now(moveBlock(s, 3, 1, 0))], ['ADBC', 'A']);
  const third = goTo(s, 2);
  assert.deepEqual([names(moveBlock(third, 0, 3, 0)), now(moveBlock(third, 0, 3, 0))], ['BCDA', 'C']);
  assert.deepEqual([names(moveBlock(third, 2, 0, 0)), now(moveBlock(third, 2, 0, 0))], ['CABD', 'C']);
  // Pulado que sobe continua pulado.
  const skipped = moveBlock(skipItem(s, 1, 0), 1, 0, 0);
  assert.deepEqual([names(skipped), now(skipped), skipped.items[0].skipped], ['BACD', 'A', true]);
  for (const [from, to] of [[1, 1], [0, 9], [-1, 0]]) assert.equal(moveBlock(s, from, to, 0), s);
});

/** "A+B C": os que se fazem juntos, com `*` no da vez. */
const shape = (s: LiveSession) => s.items.map((i, k) => `${k === 0 ? '' : i.joined ? '+' : ' '}${i.name[0]}${k === nextIndex(s) ? '*' : ''}`).join('');
const place = (s: LiveSession) => { const t = turn(s); return t && `${s.items[t.item].name[0]}${t.row + 1}`; };

test('bi-set: um depois do outro, e o descanso só no fim da volta', () => {
  let s = joinBlocks(session(['A', 'B', 'C']), 1, 0, min(1));
  assert.equal(shape(s), 'A*+B C');
  assert.deepEqual(rowsInOrder(s, 1).map((p) => `${p.round + 1}${s.items[p.item].name}`), ['1A', '1B', '2A', '2B', '3A', '3B']);
  s = toggleRow(s, 0, 0, min(2));
  assert.deepEqual([s.rest, s.go, place(s)], [null, { item: 1, row: 0 }, 'B1']);
  s = toggleRow(s, 1, 0, min(3));
  assert.deepEqual([s.rest?.endsAt, s.go, place(s)], [min(4), null, 'A2']);
  // Começou a volta pelo segundo: falta o primeiro.
  s = toggleRow(s, 1, 1, min(5));
  assert.deepEqual([s.rest, place(s)], [null, 'A2']);
  s = toggleRow(s, 0, 1, min(6));
  assert.deepEqual([s.rest !== null, place(s)], [true, 'A3']);
  // Desmarcar tira o aviso.
  assert.equal(toggleRow(toggleRow(s, 0, 2, min(7)), 0, 2, min(7)).go, null);
  // Pular o segundo da volta: descansa, e ele continua por fazer.
  s = skipGo(toggleRow(s, 0, 2, min(7)), min(8));
  assert.deepEqual([s.rest?.endsAt, s.go, place(s)], [min(9), null, 'B3']);
  s = toggleRow(s, 1, 2, min(9));
  assert.deepEqual([place(s), doneSets(s), allSets(s)], ['C1', 6, 9]);
});

test('bi-set: juntar, separar e mudar de lugar sem perder a ligação', () => {
  const s = session(['A', 'B', 'C', 'D']);
  assert.equal(shape(joinBlocks(s, 3, 1, 0)), 'A* B+D C');
  assert.equal(shape(joinBlocks(s, 0, 2, 0)), 'B C*+A D', 'o da vez leva a vez junto, e a volta começa pelo primeiro');
  const pair = joinBlocks(s, 1, 0, 0);
  const tri = joinBlocks(pair, 1, 0, 0);
  assert.equal(shape(tri), 'A*+B+C D');
  assert.equal(joinBlocks(tri, 1, 0, 0), tri, 'até três');
  assert.equal(joinBlocks(pair, 0, 0, 0), pair);
  assert.deepEqual([shape(splitItem(pair, 1, 0)), shape(splitItem(tri, 0, 0)), shape(splitItem(tri, 1, 0)), shape(splitItem(tri, 2, 0))], ['A* B C D', 'A* B+C D', 'A*+C B D', 'A*+B C D']);
  assert.equal(splitItem(s, 0, 0), s);
  // O bloco anda inteiro.
  assert.equal(shape(moveBlock(pair, 0, 1, 0)), 'C* A+B D');
  assert.equal(shape(moveBlock(pair, 2, 0, 0)), 'D* A+B C');
  assert.equal(shape(deferItem(pair, 1, 0)), 'C* D A+B');
  // Tirar um dos dois não gruda o outro em quem não tem nada com isso.
  assert.deepEqual([shape(removeItem(pair, 0)), shape(removeItem(pair, 1)), shape(removeItem(tri, 0))], ['B* C D', 'A* C D', 'B*+C D']);
  assert.equal(canDefer(joinBlocks(session(['A', 'B']), 1, 0, 0), 0), false);
  // Pulado hoje: o outro segue sozinho, com descanso.
  const alone = toggleRow(skipItem(pair, 1, 0), 0, 0, min(1));
  assert.deepEqual([alone.go, alone.rest !== null, shape(alone)], [null, true, 'A*+B C D']);
  assert.deepEqual(addRound(pair, 0).items.map((i) => i.sets.length), [4, 4, 3, 3]);
});

test('drop-set: baixa 20%, sem descanso, e não conta como série nova', () => {
  const known = [past(20, ['Remada baixa', 12, 48], ['Remada baixa', 8, 48])];
  let s = session(['Remada baixa', 'Stiff'], known);
  // Nenhuma feita: vai para a última série, sem mexer no que está acontecendo.
  assert.deepEqual(dropSpots(s, 0), [{ item: 0, series: 1, now: false }]);
  s = toggleRow(s, 0, 0, min(1));
  assert.deepEqual(dropSpots(s, 0), [{ item: 0, series: 0, now: true }, { item: 0, series: 1, now: false }]);
  s = toggleRow(s, 0, 1, min(2));
  assert.deepEqual(dropSpots(s, 0), [{ item: 0, series: 1, now: true }]);
  s = addDrop(s, 0, 1, min(2));
  assert.deepEqual([s.items[0].sets[2], s.rest, s.go, place(s)], [{ kg: 38, reps: 8, done: false, drop: true }, null, { item: 0, row: 2 }, 'R3']);
  s = toggleRow(setRow(s, 0, 2, { reps: 6 }), 0, 2, min(3));
  assert.deepEqual([s.rest !== null, s.go, doneSets(s), allSets(s), liveVolume(s)], [true, null, 2, 5, 48 * 20 + 38 * 6]);
  // De novo, em cima do que baixou. Pular tira a linha e volta ao descanso.
  s = addDrop(s, 0, 1, min(3));
  assert.deepEqual([s.items[0].sets[3].kg, s.rest], [30, null]);
  s = skipGo(s, min(4));
  assert.deepEqual([s.items[0].sets.length, s.rest?.endsAt, place(s)], [3, min(5), 'S1']);
  assert.deepEqual(dropSpots(session(['Inventado', 'Flexão']), 1), [], 'sem carga não há o que baixar');
});

test('drop-set planejado antes: a carga acompanha a série, e as outras séries não se misturam', () => {
  let s = addDrop(addDrop(session(['Stiff']), 0, 1, 0), 0, 1, 0);
  const rows = (x: LiveSession) => x.items[0].sets.map((r) => `${r.drop ? '↓' : ''}${r.kg}`).join(' ');
  assert.deepEqual([rows(s), s.go], ['20 20 ↓15 ↓12.5 20', null]);
  assert.equal(rows(setRow(s, 0, 0, { kg: 50 })), '50 50 ↓40 ↓32.5 50', 'primeira vez: as de baixo acompanham');
  assert.equal(rows(setRow(s, 0, 2, { kg: 10 })), '20 20 ↓10 ↓7.5 20', 'mudar a carga baixada não muda as séries');
  assert.equal(rows(addRow(s, 0)), '20 20 ↓15 ↓12.5 20 20');
  assert.equal(rows(cut(s, 0, 2)), '20 20 ↓12.5 20', 'o drop-set sai sozinho');
  s = toggleRow(s, 0, 1, min(1));
  assert.deepEqual([place(s), s.rest], ['S3', null]);
  s = toggleRow(s, 0, 2, min(1));
  assert.equal(place(s), 'S4');
  assert.equal(rows(cut(s, 0, 1)), '20 20', 'a série leva o drop-set dela junto');
  const last = addDrop(session(['Stiff']), 0, 2, 0);
  assert.equal(rows(removeRow(last, 0)), '20 20', 'a última série sai com o drop-set dela');
  let many = session(['Stiff']);
  for (let i = 0; i < 9; i++) many = addDrop(many, 0, 0, 0);
  assert.equal(many.items[0].sets.length, 7);
});

test('drop-set dentro do bi-set: baixa a carga, depois vai para o outro', () => {
  let s = joinBlocks(session(['Stiff', 'Hack']), 1, 0, 0);
  s = addDrop(toggleRow(s, 0, 0, min(1)), 0, 0, min(1));
  assert.equal(place(s), 'S2');
  assert.equal(place(skipGo(s, min(2))), 'H1', 'pular o drop-set segue para o outro exercício');
  s = toggleRow(s, 0, 1, min(2));
  assert.deepEqual([place(s), s.rest], ['H1', null]);
  assert.notEqual(toggleRow(s, 1, 0, min(3)).rest, null);
});

test('bi-set e drop-set vão para o histórico e voltam no treino seguinte', () => {
  let s = joinBlocks(session(['Supino reto', 'Stiff', 'Hack'], history), 2, 0, 0);
  assert.equal(shape(s), 'S*+H S');
  s = addDrop(toggleRow(s, 0, 0, min(1)), 0, 0, min(1));
  s = finish(toggleRow(toggleRow(s, 0, 1, min(2)), 1, 0, min(3)), T0);
  const saved: Activity = { id: 'novo', ...sessionActivity(s, history) };
  assert.deepEqual(saved.sets.map((x) => [x.exercise, x.weightKg, x.drop, x.joined]), [['Supino reto', 40, undefined, undefined], ['Supino reto', 32.5, true, undefined], ['Hack', 5, undefined, true]]);
  const again = repeatWorkout(newSession('m2'), lastWorkout([saved, ...history])!, [saved, ...history]);
  assert.equal(shape(again), 'S*+H');
  assert.deepEqual(again.items[0].sets, [{ kg: 40, reps: 10, done: false }, { kg: 32.5, reps: 10, done: false, drop: true }]);
  // Só um dos dois foi feito: não houve bi-set.
  const half = finish(toggleRow(joinBlocks(session(['Stiff', 'Hack']), 1, 0, 0), 1, 0, min(1)), T0);
  assert.equal(sessionActivity(half, []).sets[0].joined, undefined);
});

test('excluir uma série: sai qualquer uma, e desfazer devolve no mesmo lugar', () => {
  let s = set(session(['Supino reto', 'Stiff'], history), min(1));
  const reps = (x: LiveSession, i = 0) => x.items[i].sets.map((r) => `${r.reps}${r.done ? '✓' : ''}`).join(' ');
  const first = cutAt(s, { item: 0, row: 0 })!;
  const less = removeCut(s, first, min(2));
  assert.deepEqual([reps(less), doneSets(less), less.activeAt], ['8', 0, min(2)]);
  assert.equal(reps(restoreCut(less, first)), '10✓ 8');
  // Entre excluir e desfazer, a pessoa fez outra série e trocou a ordem.
  const later = moveBlock(toggleRow(less, 0, 0, min(3)), 0, 1, min(3));
  assert.equal(reps(restoreCut(later, first), 1), '10✓ 8✓');
  assert.equal(restoreCut(session(['Stiff']), { ...first, session: 'outro' }).items.length, 1, 'treino já salvo não recebe nada de volta');
  assert.equal(cutAt(s, { item: 0, row: 9 }), null);
  // A última que faltava leva o descanso junto.
  s = toggleRow(single(session(['Stiff', 'Hack'])), 0, 0, min(1));
  assert.ok(s.rest);
  assert.equal(cut(s, 1, 0).rest, null);
});

test('excluir a única série tira o exercício, e desfazer o traz de volta', () => {
  const s = { ...joinBlocks(single(session(['Stiff', 'Hack', 'Leg press'])), 1, 0, 0), planId: 'f1', title: 'Pernas' };
  const names = (x: LiveSession) => x.items.map((i) => `${i.joined ? '+' : ''}${i.name}`).join(' ');
  assert.equal(names(s), 'Stiff +Hack Leg press');
  const hack = cutAt(s, { item: 1, row: 0 })!;
  assert.deepEqual([hack.gone, names(removeCut(s, hack, 0)), names(restoreCut(removeCut(s, hack, 0), hack))], [true, 'Stiff Leg press', 'Stiff Hack Leg press']);
  const press = cutAt(s, { item: 2, row: 0 })!;
  assert.equal(names(restoreCut(removeCut(s, press, 0), press)), 'Stiff +Hack Leg press');
  // Esvaziado, o treino deixa de ser da ficha; desfeito, volta a ser.
  const alone = { ...single(session(['Stiff'])), planId: 'f1', title: 'Pernas' };
  const only = cutAt(alone, { item: 0, row: 0 })!;
  const empty = removeCut(alone, only, 0);
  assert.deepEqual([empty.items.length, empty.planId], [0, null]);
  assert.deepEqual([restoreCut(empty, only).planId, restoreCut(empty, only).title, place(restoreCut(empty, only))], ['f1', 'Pernas', 'S1']);
});

test('substituir: o que falta passa para o outro, e o que foi feito fica no antigo', () => {
  let s = start(addItems(newSession('s'), ['Supino reto', 'Rosca alternada', 'Stiff'], []), 0);
  s = joinBlocks(s, 1, 0, 1);
  // Nada feito: troca no lugar, sem desfazer o bi-set, com a carga da última vez.
  const whole = replaceItem(s, 1, 'Supino reto', history, 5);
  assert.deepEqual(whole.items.map((i) => [i.name, i.joined ?? false, i.from ?? null]), [['Supino reto', false, null], ['Supino reto', true, 'Rosca alternada'], ['Stiff', false, null]]);
  assert.deepEqual(whole.items[1].sets.map((r) => [r.kg, r.reps, r.done]), [[40, 10, false], [42.5, 8, false], [42.5, 8, false]]);
  // Uma feita: ela fica no antigo, sozinho em cima, e a vez continua no lugar certo.
  s = toggleRow(s, 0, 0, 10);
  assert.deepEqual(s.go, { item: 1, row: 0 });
  const half = replaceItem(s, 0, 'Crucifixo', [], 20);
  assert.deepEqual(half.items.map((i) => [i.name, i.sets.length, i.joined ?? false]), [['Supino reto', 1, false], ['Crucifixo', 2, false], ['Rosca alternada', 3, true], ['Stiff', 3, false]]);
  assert.deepEqual([half.at, half.go, turn(half), doneSets(half), allSets(half)], [1, { item: 2, row: 0 }, { item: 2, row: 0 }, 1, 9]);
  // Tudo feito, pausado ou o mesmo nome: nada muda.
  const done = markAll(s, 2, 30);
  assert.equal(canReplace(done.items[2]), false);
  assert.equal(replaceItem(done, 2, 'Hack', [], 31), done);
  assert.equal(replaceItem(s, 2, 'stiff', [], 31), s);
  const stopped = pause(s, 40);
  assert.equal(replaceItem(stopped, 2, 'Hack', [], 41), stopped);
});

test('a roda do descanso: de 5 em 5 até dois minutos, de 15 em 15 depois, e sempre com o atual', () => {
  const all = restChoices(60);
  assert.deepEqual([all[0], all[1], all[all.length - 1], all.includes(125), all.includes(135)], [15, 20, 600, false, true]);
  assert.ok(restChoices(127).includes(127));
  assert.deepEqual(all, [...new Set(all)].sort((a, b) => a - b));
});

test('já fiz: marca de uma vez as séries que faltam, com os números das linhas', () => {
  let s = set(session(['Supino reto', 'Stiff'], history), min(1));
  s = markAll(setRow(s, 0, 1, { kg: 45, reps: 6 }), 0, min(2));
  assert.deepEqual([madeSets(s.items[0]).map((r) => [r.kg, r.reps]), nextIndex(s), s.rest], [[[40, 10], [45, 6]], 1, null]);
  assert.equal(markAll(s, 0, min(3)), s);
});

test('duração corrigida: aumentar começa o treino mais cedo, e série nova desfaz', () => {
  const s = finish(set(session(['Stiff']), min(30)), T0);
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
