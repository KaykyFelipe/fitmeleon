import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MORE_SPORTS, newSport, SPORT_IDS, type SportForm, type SportId } from './more-sports.ts';
import { editOf, type Target } from './sport-edit.ts';

const turn = (id: SportId, form: SportForm, target: Target, chosen: number[]): SportForm => ({ ...form, ...editOf(id, form, target).apply(chosen) });

test('toda roda abre no valor que já está escolhido, e confirmar sem girar não muda nada', () => {
  for (const id of SPORT_IDS) {
    const targets: Target[] = ['time', ...MORE_SPORTS[id].fields.map((_, field): Target => ({ field }))];
    let form = newSport(id);
    for (const t of targets) form = turn(id, form, t, editOf(id, form, t).columns.map((c) => c.labels.length - 1));
    for (const t of targets) {
      const { columns, apply } = editOf(id, form, t);
      assert.ok(columns.every((c) => c.start >= 0 && c.start < c.labels.length), id);
      assert.deepEqual({ ...form, ...apply(columns.map((c) => c.start)) }, form, id);
    }
  }
});

test('o número grande de cada esporte', () => {
  assert.deepEqual(turn('futebol', newSport('futebol'), 'hero', [3, 2]).nums, { us: 3, them: 2 });
  assert.deepEqual(turn('surfe', newSport('surfe'), 'hero', [12]).nums, { waves: 12 });
  assert.deepEqual(turn('natacao', newSport('natacao'), 'hero', [60]).nums, { pool: 25, laps: 60 });
  assert.deepEqual(turn('remo', newSport('remo'), 'hero', [5, 3]).nums, { meters: 5150 });
  assert.equal(turn('ioga', newSport('ioga'), 'hero', [0, 40]).durationS, 2400);
  assert.equal(editOf('carate', newSport('carate'), 'hero').title, 'Tempo');
  assert.equal(editOf('carate', { ...newSport('carate'), picks: { training: 'Kumite' } }, 'hero').title, 'Pontos');
});

test('tênis: um set por vez, e o terceiro vai além de 7', () => {
  const form = turn('tenis', newSport('tenis'), { set: 1 }, [6, 4]);
  assert.deepEqual(form.nums, { s2us: 6, s2them: 4 });
  assert.equal(editOf('tenis', form, { set: 0 }).columns[0].labels.at(-1), '7');
  assert.equal(editOf('tenis', form, { set: 2 }).columns[0].labels.at(-1), '20');
});

test('não existe treino de zero minuto', () => {
  assert.equal(turn('danca', newSport('danca'), 'time', [0, 0]).durationS, 60);
});
