/// <reference types="node" />
// Testes do cardio na musculação. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { attachmentOf, numbersOf } from '../feed/post.ts';
import type { Activity } from '../profile/types.ts';
import { shareContent } from '../share/content.ts';
import { estimate } from './calories.ts';
import { cardioLine, lastCardio, MINUTE_CHOICES, partsOf } from './cardio.ts';
import { CARDIO, findExercise, isCardio } from './catalog.ts';
import { cardioFor, NO_FILTER, sectionsFor } from './choose.ts';
import { activityLine } from './describe.ts';
import {
  addItems, canPair, closeCardio, doneText, finish, idleMs, IDLE_MS, joinBlocks, lastWorkout, leftText, liveSeries, moveBlock, newSession, nudgeCardio, pause, pauseCardio, repeatWorkout, replaceItem,
  resume, runningCardio, sessionActivity, setCardioMeters, settleIdle, start, startCardio, timerMs, toggleRow, turn, type LiveSession,
} from './live.ts';
import {
  asPlan, canJoinIn, exercisesFrom, exerciseText, hasChanges, newPlanExercise, planChanges, planSession, planSize, setPlanMinutes, stepPlanMeters, suggestedName, updatedExercises, type Plan,
} from './plans.ts';

const T0 = new Date(2026, 11, 28, 19, 0).getTime();
const min = (n: number) => T0 + n * 60_000;
const plan: Plan = {
  id: 'p1', modality: 'gym', letter: 'A', name: 'Peito', format: null, rounds: null,
  exercises: [{ name: 'Supino reto', sets: 2, reps: 10 }, { name: 'Esteira', sets: 1, reps: 1, minutes: 12 }, { name: 'Tríceps na corda', sets: 1, reps: 12 }],
};
const open = (): LiveSession => start(planSession(plan, 's1', []), T0);
const timer = (s: LiveSession, i = 1) => s.items[i].cardio!;
const saved = (s: LiveSession): Activity => ({ id: 's1', ...sessionActivity(s, []) });
const everything = (): Activity => {
  let s = toggleRow(toggleRow(open(), 0, 0, min(1)), 0, 1, min(3));
  s = setCardioMeters(startCardio(s, 1, min(5)), 1, 1500);
  s = toggleRow(s, 1, 0, min(17));
  return saved(finish(toggleRow(s, 2, 0, min(20)), min(21)));
};

test('cardio: os cinco aparelhos, com os nomes novos e os antigos', () => {
  assert.deepEqual(CARDIO.map((e) => e.name), ['Esteira', 'Bicicleta ergométrica', 'Elíptico', 'Remo indoor', 'Simulador de escadas']);
  assert.equal(findExercise('Remo')?.name, 'Remo indoor');
  assert.equal(findExercise('escada')?.id, 'escada');
  assert.ok(isCardio('Escada') && !isCardio('Remada curvada') && !isCardio('Corrida'));
  assert.deepEqual(cardioFor('').flatMap((s) => s.names).length, 5);
  assert.deepEqual(cardioFor('esteira')[0].names, ['Esteira']);
  assert.ok(!sectionsFor('gym', NO_FILTER, []).flatMap((s) => s.names).some(isCardio), 'não se mistura com a musculação');
});

test('cardio na ficha: qualquer minuto, distância livre e nada de bi-set', () => {
  assert.deepEqual(newPlanExercise('Esteira'), { name: 'Esteira', sets: 1, reps: 1, minutes: 10 });
  assert.deepEqual([MINUTE_CHOICES[0], MINUTE_CHOICES[6], MINUTE_CHOICES.at(-1)], [1, 7, 180]);
  const list = setPlanMinutes(plan.exercises, 1, 23);
  assert.equal(exerciseText('gym', list[1]), '23 min');
  assert.equal(exerciseText('gym', stepPlanMeters(list, 1, true)[1]), '23 min · 0,5 km');
  assert.equal(exerciseText('gym', stepPlanMeters(stepPlanMeters(list, 1, true), 1, false)[1]), '23 min');
  assert.ok(!canJoinIn(list, 0, 1) && canJoinIn(list, 0, 2));
  assert.equal(planSize(plan), '2 exercícios · 12 min de cardio');
  assert.equal(planSize({ ...plan, exercises: [plan.exercises[1]] }), '12 min de cardio');
  assert.equal(suggestedName([plan.exercises[1]]), 'Cardio');
  assert.equal(suggestedName(plan.exercises), 'Peito e tríceps');
});

test('relógio: corre, pausa, continua, muda e termina', () => {
  let s = startCardio(open(), 1, min(5));
  assert.equal(timer(s).goalS, 12 * 60);
  s = pauseCardio(s, 1, min(8));
  assert.equal(timerMs(timer(s), min(20)), 3 * 60_000);
  s = nudgeCardio(startCardio(s, 1, min(10)), 1, 1, min(10));
  assert.equal(timer(s).goalS, 13 * 60);
  // Passa do combinado e continua contando.
  s = toggleRow(s, 1, 0, min(25));
  assert.equal(timer(s).ms, 18 * 60_000);
  assert.ok(s.items[1].sets[0].done && s.rest === null && s.lastAt === min(25));
  assert.equal(timer(nudgeCardio(s, 1, -3, min(26))).ms, 15 * 60_000, 'depois de feito, corrige o tempo');
  assert.equal(timer(toggleRow(open(), 1, 0, min(1))).ms, 12 * 60_000, 'sem ligar o relógio, vale o combinado');
  const undone = toggleRow(s, 1, 0, min(27));
  assert.equal(timerMs(timer(startCardio(undone, 1, min(30))), min(31)), 19 * 60_000, 'desmarcado, continua de onde parou');
});

test('relógio: um por vez, encerra o descanso e para com o treino', () => {
  let s = toggleRow(open(), 0, 0, min(1));
  assert.ok(s.rest);
  s = startCardio(addItems(s, ['Elíptico'], []), 1, min(2));
  assert.equal(s.rest, null);
  s = startCardio(s, 3, min(4));
  assert.deepEqual([runningCardio(s), timer(s).ms], [3, 2 * 60_000]);
  s = resume(pause(s, min(6)), min(60));
  assert.equal(timerMs(timer(s, 3), min(61)), 3 * 60_000);
  assert.equal(runningCardio(resume(pause(pauseCardio(s, 3, min(61)), min(62)), min(70))), null, 'parado antes, continua parado');
});

test('parado sem marcar: o cardio conta como atividade até o tempo combinado', () => {
  let s = startCardio(nudgeCardio(open(), 1, 28, T0), 1, T0);
  assert.equal(timer(s).goalS, 40 * 60);
  assert.equal(idleMs(s, min(39)), 0);
  assert.equal(idleMs(s, min(65)), 25 * 60_000);
  assert.ok(idleMs(s, min(65)) >= IDLE_MS);
  s = settleIdle(s, true, min(65));
  assert.equal(timerMs(timer(s), min(65)), 40 * 60_000, 'o que saiu do treino sai do cardio');
});

test('concluir com o cardio correndo guarda o que foi feito; menos de um minuto, não', () => {
  const s = startCardio(open(), 1, min(1));
  assert.equal(finish(s, T0 + 80_000).phase, 'live');
  const done = finish(s, min(8));
  assert.deepEqual([done.phase, done.lastAt, saved(done).cardio?.[0].durationS], ['end', min(8), 7 * 60]);
  assert.equal(doneText(s, min(8)), '7 min de cardio');
  assert.equal(leftText(s), '3 séries e 1 cardio');
  assert.equal(leftText(closeCardio(s, min(8))), '3 séries');
  assert.deepEqual(liveSeries(s), { done: 0, all: 3 });
  // Largado no meio, com séries depois: o treino acabou na última série.
  const left = finish(toggleRow(pauseCardio(s, 1, min(4)), 0, 0, min(10)), min(30));
  assert.deepEqual([left.lastAt, saved(left).cardio?.[0].durationS], [min(10), 3 * 60]);
});

test('ordem livre: o cardio vai para qualquer lugar e não entra em bi-set', () => {
  const s = open();
  assert.deepEqual(moveBlock(s, 1, 0, T0).items.map((i) => i.name), ['Esteira', 'Supino reto', 'Tríceps na corda']);
  assert.equal(turn(moveBlock(s, 1, 0, T0))?.item, 0);
  assert.ok(!canPair(s, 0, 1) && canPair(s, 0, 2));
  assert.equal(joinBlocks(s, 1, 0, T0), s);
});

test('substituir: aparelho por aparelho, com o mesmo tempo', () => {
  const s = open();
  const other = replaceItem(s, 1, 'Elíptico', [], T0);
  assert.deepEqual([other.items[1].name, timer(other).goalS], ['Elíptico', 12 * 60]);
  assert.equal(replaceItem(s, 1, 'Stiff', [], T0), s);
  assert.equal(replaceItem(s, 0, 'Esteira', [], T0), s);
  const swapped = toggleRow(other, 1, 0, min(12));
  const changes = planChanges(plan, swapped);
  assert.deepEqual(changes.swapped, [{ from: 'Esteira', to: 'Elíptico' }]);
  const all = { order: true, swapped: true, removed: true, sets: true, drops: true, added: true };
  assert.deepEqual(updatedExercises(plan, swapped, all)[1], { name: 'Elíptico', sets: 1, reps: 1, minutes: 12 });
});

test('atualizar a ficha: fazer mais tempo vale só para o dia; cardio novo entra com o tempo feito', () => {
  const longer = toggleRow(startCardio(open(), 1, T0), 1, 0, min(20));
  assert.ok(!hasChanges(planChanges(plan, longer)));
  const more = addItems(open(), ['Esteira'], []);
  const s = toggleRow(startCardio(more, 3, T0), 3, 0, min(9));
  assert.deepEqual(planChanges(plan, s).added, [{ name: 'Esteira', sets: 1, reps: 1, minutes: 9 }]);
});

test('treino salvo: o cardio fica no lugar em que foi feito, fora das séries', () => {
  const a = everything();
  assert.equal(a.sets.length, 3);
  assert.deepEqual(a.cardio, [{ exercise: 'Esteira', durationS: 720, distanceM: 1500, at: 2 }]);
  assert.deepEqual(partsOf(a).map((p) => p.name), ['Supino reto', 'Esteira', 'Tríceps na corda']);
  assert.equal(cardioLine(a.cardio![0]), '12 min · 1,5 km');
  assert.equal(lastCardio([a], 'esteira')?.cardio.durationS, 720);
  assert.equal(a.title, 'Peito');
  assert.ok(!('cardio' in saved(finish(toggleRow(open(), 0, 0, min(1)), min(2)))), 'sem cardio, o campo não existe');
});

test('repetir e virar ficha: mesma ordem, e a distância feita não vira meta', () => {
  const a = everything();
  assert.deepEqual(exercisesFrom(a)[1], { name: 'Esteira', sets: 1, reps: 1, minutes: 12, meters: 1500 });
  assert.equal(asPlan(exercisesFrom(a))[1].meters, 0);
  const s = repeatWorkout(newSession('s2'), lastWorkout([a])!, [a]);
  assert.deepEqual(s.items.map((i) => i.cardio?.goalS ?? null), [null, 720, null]);
  const only: Activity = { ...a, sets: [], cardio: [{ ...a.cardio![0], at: 0 }, { ...a.cardio![0], at: 0 }] };
  assert.deepEqual(lastWorkout([only])?.names, ['Esteira', 'Esteira']);
});

test('números: lista, post e imagem mostram os minutos', () => {
  const a = everything();
  assert.match(activityLine(a), /12 min de cardio/);
  const attachment = attachmentOf(a);
  assert.equal(attachment.sets, 3);
  assert.deepEqual(numbersOf(attachment).at(-1), { value: '12min', label: 'cardio' });
  assert.deepEqual(shareContent(attachment).rows[1], ['Esteira', '12 min · 1,5 km']);
  assert.match(shareContent(attachment).summary, /12min de cardio/);
});

test('calorias: cada parte com o gasto dela', () => {
  const base = { ...everything(), durationS: 3600 };
  const machine = (exercise: string, distanceM: number | null = null) => estimate({ ...base, cardio: [{ exercise, durationS: 1800, distanceM, at: 0 }] }, 80);
  assert.equal(estimate({ ...base, cardio: undefined }, 80), 200);
  // Metade do tempo na musculação (100) e metade no aparelho.
  assert.equal(machine('Simulador de escadas'), 430);
  assert.equal(machine('Elíptico'), 260);
  assert.ok(machine('Esteira', 5000) > machine('Esteira', 2500));
  assert.ok(machine('Esteira') < machine('Esteira', 5000));
});
