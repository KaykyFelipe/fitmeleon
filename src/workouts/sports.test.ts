/// <reference types="node" />
// Testes dos esportes. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import type { Plan } from './plans.ts';
import { RUN_KIND_ORDER, type RunKind } from './run-kinds.ts';
import { GAP, slotAt, sportGrid, type Slot } from './sports-grid.ts';
import { alreadyDone, latest, moved, SPORT, sportLine, sportOf, sportOrder, SPORTS, toChoice, toMySports, WORKOUT_TYPES, type Sport } from './sports.ts';

const NOW = new Date(2026, 11, 23, 19);
/** Um treino de `ago` dias atrás. */
const did = (modality: Activity['modality'], ago: number, more: Partial<Activity> = {}): Activity => ({
  id: `${modality}${ago}`, modality, title: 'Costas e bíceps', startAt: new Date(2026, 11, 23 - ago, 7), durationS: 3600, calories: null, run: null, sets: [], wod: null, moves: [], ...more,
});
const went = (distanceM: number, kind: RunKind | undefined = 'run', ago = 0) => did('run', ago, { run: { kind, distanceM, elevationM: null } });
const plan = (modality: Plan['modality'], letter: string, name: string): Plan => ({ id: letter, modality, letter, name, exercises: [], format: null, rounds: null });
const ALL = { list: SPORTS, fixed: false };

test('todo tipo guardado no banco e todo tipo de GPS tem o seu esporte, uma vez só', () => {
  assert.equal(new Set(SPORTS).size, SPORTS.length);
  assert.deepEqual([...SPORTS].sort(), Object.keys(SPORT).sort());
  for (const type of WORKOUT_TYPES) assert.ok(SPORTS.some((s) => SPORT[s].type === type));
  for (const kind of RUN_KIND_ORDER) assert.equal(sportOf(went(1000, kind)), kind);
  assert.equal(sportOf(went(1000, undefined)), 'run', 'as gravadas antes de existir o tipo são corridas');
});

test('o que veio errado do aparelho ou do banco conta como nunca escolhido', () => {
  assert.equal(toChoice('natação', 5), null);
  assert.equal(toChoice(undefined, 5), null);
  assert.deepEqual(toChoice('walk', 'ontem'), { sport: 'walk', at: 0 });
  assert.equal(toMySports('gym', false, 1), null);
  assert.equal(toMySports([], false, 1), null);
  assert.equal(toMySports(['patins'], false, 1), null);
  assert.deepEqual(toMySports(['walk', 'patins', 'walk', 'gym'], 'sim', 3), { list: ['walk', 'gym'], fixed: false, at: 3 });
});

test('vale a escolha mais nova entre o aparelho e o banco', () => {
  const [old, recent] = [{ sport: 'gym', at: 1 } as const, { sport: 'home', at: 2 } as const];
  assert.equal(latest<{ sport: Sport; at: number }>(old, recent), recent);
  assert.equal(latest<{ sport: Sport; at: number }>(recent, old), recent);
  assert.equal(latest(null, old), old);
  assert.equal(latest(null, null), null);
});

test('quem já usava o app começa com o que treinou, o que tem ficha e o último aberto', () => {
  assert.deepEqual(alreadyDone([], [], null), []);
  assert.deepEqual(alreadyDone([went(3000, 'walk'), did('gym', 200)], [plan('home', 'A', 'Sala')], 'ride'), ['gym', 'home', 'walk', 'ride']);
  assert.deepEqual(alreadyDone([], [plan('run', 'A', 'Longão')], null), ['run'], 'ficha de corrida é só da Corrida');
});

test('o mais treinado nos últimos 30 dias vem na frente, e os outros não mudam entre si', () => {
  const list = [did('home', 1), did('crossfit', 2), did('home', 5), did('gym', 40), did('gym', 41), did('gym', 42)];
  assert.deepEqual(sportOrder(ALL, list, NOW, 'gym'), ['home', 'gym', 'crossfit', 'run', 'walk', 'ride', 'hike', 'trail']);
  const outside = [went(3000, 'walk', 1), went(3000, 'walk', 2), went(9000, 'run', 3)];
  assert.deepEqual(sportOrder({ list: ['run', 'walk'], fixed: false }, outside, NOW, null), ['walk', 'run'], 'caminhada não conta como corrida');
});

test('no empate, ou sem treino, vem o último aberto', () => {
  const mine = { list: ['gym', 'run', 'home'] as Sport[], fixed: false };
  assert.deepEqual(sportOrder(mine, [did('gym', 1), went(5000, 'run', 2)], NOW, 'run'), ['run', 'gym', 'home']);
  assert.deepEqual(sportOrder(mine, [did('gym', 1), went(5000, 'run', 2)], NOW, 'home'), ['gym', 'run', 'home']);
  assert.deepEqual(sportOrder(mine, [], NOW, null), mine.list);
  assert.deepEqual(sportOrder(mine, [], NOW, 'ride'), mine.list, 'um esporte fora da página não entra nela só por ter sido aberto');
});

test('depois de arrumada, a página fica na ordem da pessoa', () => {
  const list: Sport[] = ['walk', 'gym', 'home'];
  assert.deepEqual(sportOrder({ list, fixed: true }, [did('home', 0), did('home', 1)], NOW, 'home'), list);
  assert.deepEqual(moved(list, 'home', 0), ['home', 'walk', 'gym']);
  assert.deepEqual(moved(list, 'walk', 9), ['gym', 'home', 'walk']);
  assert.deepEqual(moved(list, 'gym', 1), list);
});

test('a linha diz o que já foi feito hoje, só daquele esporte', () => {
  assert.equal(sportLine('gym', [], [did('gym', 0)], NOW), 'Hoje: Costas e bíceps');
  assert.equal(sportLine('gym', [], [did('gym', 0, { title: '' })], NOW), 'Hoje: treino feito');
  assert.equal(sportLine('run', [], [went(5000), went(3204.6), went(20000, 'ride')], NOW), 'Hoje: 8,2 km');
  assert.equal(sportLine('ride', [], [went(5000), went(20000, 'ride')], NOW), 'Hoje: 20 km');
  assert.equal(sportLine('walk', [], [went(5000)], NOW), 'No seu passo');
});

test('sem treino hoje, a linha mostra a próxima ficha, o último treino ou um convite', () => {
  const plans = [plan('gym', 'A', 'Peito'), plan('gym', 'B', 'Costas'), plan('home', 'C', 'Sala'), plan('run', 'A', 'Longão')];
  assert.equal(sportLine('gym', plans, [did('gym', 1, { planId: 'A' })], NOW), 'Próxima: Costas');
  assert.equal(sportLine('home', plans, [], NOW), 'Próxima: Sala');
  assert.equal(sportLine('run', plans, [], NOW), 'Próxima: Longão');
  assert.equal(sportLine('walk', plans, [], NOW), 'No seu passo', 'a ficha de corrida não aparece na caminhada');
  assert.equal(sportLine('crossfit', plans, [did('crossfit', 3)], NOW), 'Último: há 3 dias');
});

test('treino começado e não terminado ganha de tudo', () => {
  assert.equal(sportLine('gym', [], [did('gym', 0)], NOW, true), 'Treino aberto');
});

const WIDTH = 358;
const apart = (a: Slot, b: Slot) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;

test('nenhum cartão fica por cima de outro nem sai da largura', () => {
  for (const arranging of [false, true]) {
    for (let n = 1; n <= SPORTS.length; n++) {
      const { slots, more, height } = sportGrid(n, WIDTH, 600, arranging);
      const all = more ? [...slots, more] : slots;
      assert.equal(slots.length, n);
      all.forEach((s, i) => {
        assert.ok(s.x >= 0 && s.x + s.width <= WIDTH && s.y + s.height <= height, `${n} esportes, lugar ${i}`);
        all.slice(i + 1).forEach((o) => assert.ok(apart(s, o), `${n} esportes: cartões juntos`));
      });
    }
  }
});

test('até quatro esportes cabem sem rolar; arrumando, cabem todos', () => {
  for (let n = 1; n <= 4; n++) assert.ok(sportGrid(n, WIDTH, 600).height <= 600, `${n} esportes`);
  for (let n = 1; n <= SPORTS.length; n++) assert.ok(sportGrid(n, WIDTH, 560, true).height <= 560, `arrumando ${n} esportes`);
});

test('"Outro esporte" sem par toma a linha inteira', () => {
  assert.equal(sportGrid(1, WIDTH, 600).more?.width, WIDTH);
  assert.equal(sportGrid(2, WIDTH, 600).more?.width, (WIDTH - GAP) / 2);
  assert.equal(sportGrid(3, WIDTH, 600).more?.width, WIDTH);
});

test('o cartão arrastado cai no lugar em que o meio dele está', () => {
  const { slots } = sportGrid(5, WIDTH, 560, true);
  slots.forEach((s, i) => assert.equal(slotAt(slots, s.x + s.width / 2, s.y + s.height / 2), i));
  assert.equal(slotAt(slots, -50, -80), 0);
  assert.equal(slotAt(slots, WIDTH, 2000), 4);
});
