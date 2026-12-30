import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cropOf, edited, NO_EDIT, partOf, shaped } from './edit.ts';

const photo = { width: 1200, height: 1600 };

test('sem mexer em nada, a foto é a original', () => {
  assert.equal(edited(NO_EDIT, photo), false);
  assert.deepEqual(cropOf(NO_EDIT, photo), { cx: 600, cy: 800, w: 1200, h: 1600 });
});

test('cortar e desfazer o corte volta à foto inteira', () => {
  const cut = { ...NO_EDIT, base: { cx: 300, cy: 300, w: 200, h: 200 } };
  assert.equal(shaped(cut, photo), true);
  assert.equal(shaped({ ...cut, base: null }, photo), false);
  // Quatro giros são nenhum.
  assert.equal(shaped({ ...NO_EDIT, turns: 4 }, photo), false);
  assert.equal(shaped({ ...NO_EDIT, turns: 1 }, photo), true);
});

test('só a borracha não conta como edição', () => {
  const s = { id: '1', d: 'M0 0L1 1', color: '#fff', width: 4, erase: true };
  assert.equal(edited({ ...NO_EDIT, strokes: [s] }, photo), false);
  assert.equal(edited({ ...NO_EDIT, strokes: [{ ...s, erase: false }] }, photo), true);
});

test('o pedaço do vídeo vai de 0 a 1', () => {
  assert.deepEqual(partOf({ cx: 600, cy: 400, w: 600, h: 800 }, photo), { x: 0.25, y: 0, width: 0.5, height: 0.5 });
});
