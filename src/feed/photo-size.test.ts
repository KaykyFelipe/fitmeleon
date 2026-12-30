/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { feedPhotos, besides, wholePhotos } from './photo-size.ts';

const STORY = { width: 900, height: 1600 };
const SCREEN = { width: 720, height: 1600 };
const WIDE = { width: 1600, height: 400 };
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} não é ${b}`);
const whole = (size: { width: number; height: number }, photo: { width: number; height: number }) => near(size.width / size.height, photo.width / photo.height);

test('a foto dos Stories aparece inteira, na largura toda', () => {
  const [size] = wholePhotos([STORY], 290, 546, 3);
  near(size.width, 290);
  whole(size, STORY);
});

test('a comprida demais fica mais estreita, em vez de ser cortada', () => {
  const [size] = wholePhotos([SCREEN], 290, 546, 3);
  near(size.height, 546);
  assert.ok(size.width < 290);
  whole(size, SCREEN);
});

test('a panorâmica aparece inteira, baixinha', () => {
  const [size] = wholePhotos([WIDE], 290, 546, 3);
  near(size.width, 290);
  whole(size, WIDE);
});

test('duas fotos ficam lado a lado, na mesma altura e inteiras', () => {
  const pair = [STORY, WIDE];
  const sizes = wholePhotos(pair, 290, 546, 3);
  near(sizes[0].height, sizes[1].height);
  near(sizes[0].width + 3 + sizes[1].width, 290);
  sizes.forEach((s, i) => whole(s, pair[i]));
});

test('duas compridas param na altura máxima', () => {
  const sizes = wholePhotos([SCREEN, SCREEN], 290, 170, 8);
  sizes.forEach((s) => near(s.height, 170));
});

test('foto sem medida guardada ganha um quadro de retrato', () => {
  const [size] = wholePhotos([{ width: 0, height: 0 }], 290, 546, 3);
  near(size.width / size.height, 0.8);
});

test('a foto tocada diz onde está a do lado, mesmo com larguras diferentes', () => {
  const pair = [STORY, WIDE];
  const [a, b] = wholePhotos(pair, 290, 546, 3);
  const first = { x: 60, y: 200, ...a };
  const second = { x: 60 + a.width + 3, y: 200, ...b };
  for (const [from, i] of [[first, 0], [second, 1]] as const) {
    const [left, right] = besides(from, pair, i, 3);
    near(left.x, first.x);
    near(left.width, first.width);
    near(right.x, second.x);
    near(right.width, second.width);
    near(right.height, from.height);
  }
});

test('no feed, a foto 9:16 vira um quadrado na largura toda, e as outras continuam inteiras', () => {
  assert.deepEqual(feedPhotos([{ width: 1080, height: 1920 }], 300, 600, 3), [{ width: 300, height: 300 }]);
  assert.deepEqual(feedPhotos([{ width: 1200, height: 1600 }], 300, 600, 3), [{ width: 300, height: 400 }]);
  const pair = [{ width: 1080, height: 1920 }, { width: 1080, height: 1920 }];
  assert.deepEqual(feedPhotos(pair, 300, 600, 3), wholePhotos(pair, 300, 600, 3));
});
