import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nextTrack, START, type ScrollTrack } from './scroll-direction.ts';

const MAX = 2000;
const roll = (ys: number[], from: ScrollTrack = START, max = MAX) => ys.reduce((track, y) => nextTrack(track, y, max), from);

test('recolhe ao descer e volta ao subir no meio da página', () => {
  const down = roll([0, 10, 20, 40, 300, 900]);
  assert.equal(down.hidden, true);
  assert.equal(roll([890, 880], down).hidden, false);
});

test('movimento lento conta: vários passos pequenos somam', () => {
  assert.equal(roll([100, 104, 108, 112, 116, 120, 124]).hidden, true);
});

test('tremor do dedo não muda nada', () => {
  assert.equal(roll([100, 110, 98, 109, 97, 108]).hidden, false);
  const down = roll([0, 100, 500]);
  assert.equal(roll([492, 500, 491, 499, 490], down).hidden, true);
});

test('efeito elástico no fim não devolve a navegação, e no topo não recolhe', () => {
  const end = roll([0, 1000, MAX, MAX + 80, MAX + 30, MAX]);
  assert.equal(end.hidden, true);
  assert.equal(roll([-90, -40, 0]).hidden, false);
});

test('no topo a navegação está sempre inteira', () => {
  const down = roll([0, 60]);
  assert.equal(down.hidden, true);
  assert.equal(roll([50, 8], down).hidden, false);
});

test('página que não rola nunca recolhe', () => {
  assert.equal(roll([0, 40, 80, 0], START, 0).hidden, false);
});

test('o primeiro aviso só diz onde a página está', () => {
  assert.deepEqual(roll([800]), { hidden: false, edge: 800 });
});
