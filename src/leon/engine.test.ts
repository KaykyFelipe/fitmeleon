import assert from 'node:assert/strict';
import { test } from 'node:test';

import { advance, AT, finish, newLeon, perform, type Cue, type Leon } from './engine.ts';
import { OUTLINES, TAIL_CHAIN, type Form } from './shapes.ts';
import { blocks } from './world-state.ts';

const run = (l: Leon, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) advance(l, 1 / 60);
};
const near = (a: number, b: number, off = 0.5) => assert.ok(Math.abs(a - b) <= off, `${a} longe de ${b}`);
const place = { x: 200, y: 500, size: 120 };

test('as formas têm o mesmo número de pontos, e o rabo, um elo por curva', () => {
  const sizes = Object.values(OUTLINES).map((o) => o.length);
  assert.deepEqual([...new Set(sizes)], [192]);
  assert.equal(newLeon().trail.length, TAIL_CHAIN.turns.length);
});

test('o salto passa por cima e para no lugar certo', () => {
  const l = newLeon();
  perform(l, [{ do: 'put', to: place }, { do: 'jump', at: 0.3, to: { x: 60, y: 300, size: 60 }, time: 0.6, high: 200 }], true);
  run(l, 0.6);
  assert.ok(l.place.y < 300, 'no meio do salto ele está acima da chegada');
  assert.equal(l.aim[AT.side], -1, 'vira para onde vai');
  run(l, 2);
  assert.deepEqual(l.place, { x: 60, y: 300, size: 60 });
  near(l.v[AT.squash], 0, 0.02);
});

test('sem lugar ele não aparece, e o primeiro salto vem de fora da tela', () => {
  const l = newLeon();
  run(l, 0.5);
  assert.equal(l.shown, false);
  perform(l, [{ do: 'jump', to: place }], true);
  advance(l, 1 / 60);
  assert.ok(l.shown && l.place.y < 0);
});

test('roteiro novo larga o que faltava do anterior', () => {
  const l = newLeon();
  perform(l, [{ do: 'put', to: place }, { do: 'jump', at: 1, to: { x: 0, y: 0, size: 10 } }], true);
  run(l, 0.2);
  perform(l, [{ do: 'face', face: 'happy' }], true);
  run(l, 3);
  assert.deepEqual(l.place, place);
  assert.equal(l.face, 'happy');
});

test('roteiro trocado no meio de um salto ou de uma lambida termina inteiro', () => {
  const l = newLeon();
  perform(l, [{ do: 'put', to: place }, { do: 'lick', at: 0.1, x: 20, y: 20, hold: 2 }, { do: 'form', at: 0.2, form: 'apple' }], true);
  run(l, 0.3);
  perform(l, [{ do: 'jump', to: { x: 90, y: 90, size: 50 } }, { do: 'form', at: 0.1, form: 'chameleon' }], true);
  run(l, 4);
  assert.deepEqual(l.place, { x: 90, y: 90, size: 50 });
  assert.equal(l.lick, null);
  assert.equal(l.v[AT.jaw] < 0.05 && l.v[AT.legs] > 0.95, true);
  near(l.points[0], OUTLINES.chameleon[0]);
});

test('vira cada forma e volta sem perder o contorno', () => {
  const l = newLeon();
  perform(l, [{ do: 'put', to: place }], true);
  for (const form of ['apple', 'dumbbell', 'timer', 'flame', 'chameleon'] as Form[]) {
    perform(l, [{ do: 'form', form }], true);
    run(l, 2);
    OUTLINES[form].forEach((v, i) => near(l.points[i], v));
    assert.equal(l.morphing, false);
  }
});

test('meia hora parado: nada explode, ele pisca e a fila não cresce', () => {
  const l = newLeon(3);
  perform(l, [{ do: 'put', to: place }, { do: 'watch', x: 10, y: 900 }], true);
  let blinks = 0;
  let shut = false;
  for (let i = 0; i < 1800 * 30; i++) {
    advance(l, 1 / 30);
    const now = l.v[AT.open] < 0.3;
    if (now && !shut) blinks++;
    shut = now;
  }
  assert.ok(l.v.every(Number.isFinite) && l.points.every(Number.isFinite));
  assert.ok(blinks > 300, `${blinks} piscadas`);
  assert.ok(l.queue.length < 8);
});

test('volta de uma pausa longa sem disparar tudo de uma vez', () => {
  const l = newLeon();
  perform(l, [{ do: 'put', to: place }], true);
  advance(l, 600);
  assert.ok(l.t < 0.2);
});

test('com movimento reduzido, vai direto à última pose', () => {
  const l = newLeon();
  const cues: Cue[] = [
    { do: 'jump', to: { x: 1, y: 2, size: 3 } }, { do: 'face', at: 1, face: 'wow' }, { do: 'jump', at: 2, to: place, spin: true }, { do: 'form', at: 3, form: 'timer' }, { do: 'form', at: 4, form: 'chameleon', face: 'happy' },
  ];
  perform(l, cues, true);
  finish(l);
  assert.deepEqual(l.place, place);
  assert.equal(l.face, 'happy');
  assert.equal(l.v[AT.squash], 0);
  assert.equal(l.v[AT.open], 0, 'sorrindo, o olho é só o risco');
  assert.deepEqual(l.points, OUTLINES.chameleon);
  assert.equal(l.trip, null);
});

test('de um a sete blocos de refeição cabem na largura', () => {
  for (let n = 1; n <= 7; n++) {
    const all = blocks(n);
    assert.equal(all.length, n);
    assert.ok(all[0]!.x - all[0]!.width / 2 >= 60 && all[n - 1]!.x + all[n - 1]!.width / 2 <= 1020);
    for (let i = 1; i < n; i++) assert.ok(all[i]!.x - all[i - 1]!.x > all[i]!.width);
  }
});
