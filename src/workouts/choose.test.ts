/// <reference types="node" />
// Testes da escolha de exercícios. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Activity } from '../profile/types.ts';
import { findExercise } from './catalog.ts';
import { equipmentFor, musclesFor, NO_FILTER, sectionsFor, type Filter } from './choose.ts';

const did = (...names: string[]): Activity => ({
  id: 'x', modality: 'gym', title: '', startAt: new Date(2026, 11, 22, 8), durationS: 3600, calories: null, run: null, wod: null, moves: [],
  sets: names.map((exercise) => ({ exercise, reps: 10, weightKg: 20, record: false })),
});
const names = (filter: Partial<Filter>, history: Activity[] = []) => sectionsFor('gym', { ...NO_FILTER, ...filter }, history).flatMap((s) => s.names);

test('escolher: cada variação é uma linha, sem repetir', () => {
  const triceps = names({ muscles: ['triceps'] });
  assert.ok(triceps.includes('Tríceps na polia') && triceps.includes('Tríceps coice'));
  assert.ok(triceps.every((n) => findExercise(n)?.primary === 'triceps'));
  const all = names({}, [did('Leg press', 'leg press', 'Supino reto')]);
  assert.equal(new Set(all).size, all.length);
});

test('escolher: dois músculos somam, músculo com equipamento aperta', () => {
  const both = names({ muscles: ['chest', 'triceps'] });
  assert.equal(both.length, names({ muscles: ['chest'] }).length + names({ muscles: ['triceps'] }).length);
  assert.ok(names({ muscles: ['chest', 'triceps'], equipment: ['Polia'] }).every((n) => findExercise(n)?.equipment === 'Polia' && ['chest', 'triceps'].includes(findExercise(n)!.primary)));
});

test('escolher: a busca acha pelo nome, pelo músculo e pelo equipamento', () => {
  assert.deepEqual(names({ text: 'coice' }), ['Tríceps coice', 'Tríceps coice na polia']);
  assert.ok(names({ text: 'supino' }).indexOf('Supino reto') < names({ text: 'supino' }).indexOf('Supino com halteres'));
  assert.ok(names({ text: 'lunge' }).includes('Afundo com barra'));
  assert.ok(names({ text: 'triceps polia' }).includes('Tríceps testa na polia'));
  assert.ok(names({ text: 'smith' }).length >= 5);
  assert.deepEqual(names({ text: 'zzz' }), []);
});

test('escolher: o que a pessoa fez vem no alto, até o que ela inventou', () => {
  const history = [did('Supino do João', 'Leg press')];
  assert.deepEqual(sectionsFor('gym', NO_FILTER, history)[0], { title: 'Você já fez', names: ['Supino do João', 'Leg press'] });
  assert.deepEqual(sectionsFor('gym', { ...NO_FILTER, muscles: ['quads'] }, history)[0].names, ['Leg press']);
  assert.deepEqual(sectionsFor('moves', NO_FILTER, []).map((s) => s.title), ['Funcionais', 'Da musculação']);
});

test('escolher: os números dos filtros batem com a lista', () => {
  for (const { muscle, many } of musclesFor('gym', { ...NO_FILTER, equipment: ['Halteres'] })) assert.equal(many, names({ muscles: [muscle], equipment: ['Halteres'] }).length, muscle);
  for (const { equipment, many } of equipmentFor('gym', { ...NO_FILTER, muscles: ['back'] })) assert.equal(many, names({ muscles: ['back'], equipment: [equipment] }).length, equipment);
  assert.ok(musclesFor('gym', NO_FILTER).every((m) => m.many > 0));
  assert.ok(equipmentFor('gym', NO_FILTER).every((q) => q.many > 0));
});

test('escolher: a ordem alfabética é a do português, com e sem acento', () => {
  for (const { names } of [...sectionsFor('gym', NO_FILTER, []), ...sectionsFor('moves', NO_FILTER, [])])
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'pt-BR')));
});
