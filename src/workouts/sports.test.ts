/// <reference types="node" />
// Testes dos tipos de treino. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import type { Plan } from './plans.ts';
import { latest, sportLine, sportOrder, SPORTS, toChoice } from './sports.ts';

const NOW = new Date(2026, 11, 23, 19);
/** Um treino de `ago` dias atrás. */
const did = (modality: Activity['modality'], ago: number, more: Partial<Activity> = {}): Activity => ({
  id: `${modality}${ago}`, modality, title: 'Costas e bíceps', startAt: new Date(2026, 11, 23 - ago, 7), durationS: 3600, calories: null, run: null, sets: [], wod: null, moves: [], ...more,
});
const run = (distanceM: number, kind: 'run' | 'ride' = 'run') => did('run', 0, { run: { kind, distanceM, elevationM: null } });
const plan = (modality: Plan['modality'], letter: string, name: string): Plan => ({ id: letter, modality, letter, name, exercises: [], format: null, rounds: null });

test('o que veio errado do aparelho ou do banco conta como nunca escolhido', () => {
  assert.equal(toChoice('natação', 5), null);
  assert.equal(toChoice(undefined, 5), null);
  assert.deepEqual(toChoice('run', 'ontem'), { sport: 'run', at: 0 });
});

test('vale a escolha mais nova entre o aparelho e o banco', () => {
  const [old, recent] = [{ sport: 'gym', at: 1 } as const, { sport: 'home', at: 2 } as const];
  assert.equal(latest(old, recent), recent);
  assert.equal(latest(recent, old), recent);
  assert.equal(latest(null, old), old);
  assert.equal(latest(null, null), null);
});

test('o tipo mais treinado nos últimos 30 dias vem na frente, e os outros ficam na ordem de sempre', () => {
  const list = [did('home', 1), did('crossfit', 2), did('home', 5), did('gym', 40), did('gym', 41), did('gym', 42)];
  assert.deepEqual(sportOrder(list, NOW, 'gym'), ['home', 'gym', 'run', 'crossfit']);
});

test('no empate, ou sem treino, vem o último aberto', () => {
  assert.deepEqual(sportOrder([did('gym', 1), did('run', 2)], NOW, 'run'), ['run', 'gym', 'crossfit', 'home']);
  assert.deepEqual(sportOrder([did('gym', 1), did('run', 2)], NOW, 'home'), SPORTS);
  assert.deepEqual(sportOrder([], NOW, 'crossfit'), ['crossfit', 'gym', 'run', 'home']);
  assert.deepEqual(sportOrder([], NOW, null), SPORTS);
});

test('a linha diz o que já foi feito hoje', () => {
  assert.equal(sportLine('gym', [], [did('gym', 0)], NOW), 'Hoje: Costas e bíceps');
  assert.equal(sportLine('gym', [], [did('gym', 0, { title: '' })], NOW), 'Hoje: treino feito');
  assert.equal(sportLine('run', [], [run(5000), run(3204.6)], NOW), 'Hoje: 8,2 km');
  assert.equal(sportLine('run', [], [run(20000, 'ride')], NOW), 'Hoje: 20 km');
});

test('sem treino hoje, a linha mostra a próxima ficha, o último treino ou um convite', () => {
  const plans = [plan('gym', 'A', 'Peito'), plan('gym', 'B', 'Costas'), plan('home', 'C', 'Sala')];
  assert.equal(sportLine('gym', plans, [did('gym', 1, { planId: 'A' })], NOW), 'Próxima ficha: Costas');
  assert.equal(sportLine('home', plans, [], NOW), 'Próxima ficha: Sala');
  assert.equal(sportLine('crossfit', plans, [did('crossfit', 3)], NOW), 'Último treino: há 3 dias');
  assert.equal(sportLine('run', plans, [did('gym', 0)], NOW), 'Corrida, caminhada e mais');
});

test('treino começado e não terminado ganha de tudo', () => {
  assert.equal(sportLine('gym', [], [did('gym', 0)], NOW, true), 'Treino aberto');
});
