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

test('no feed, a foto em pé aparece inteira e para em 1,25 da largura da coluna', () => {
  for (const photo of [STORY, SCREEN, { width: 1200, height: 1600 }]) {
    const [size] = feedPhotos([photo], 300, 3);
    near(size.height, 375);
    whole(size, photo);
  }
  // Medido no X: coluna de 495, print de 1206 x 2622.
  near(Math.round(feedPhotos([{ width: 1206, height: 2622 }], 495, 5)[0].width), 285);
});

test('no feed, da 4:5 para baixo a foto ocupa a largura toda', () => {
  for (const photo of [{ width: 1080, height: 1350 }, { width: 900, height: 900 }, { width: 1600, height: 900 }, WIDE]) {
    const [size] = feedPhotos([photo], 300, 3);
    near(size.width, 300);
    whole(size, photo);
  }
});

test('no feed, o vídeo sozinho chega a 1,5 da largura; ao lado de uma foto, segue a regra dela', () => {
  const video = { ...STORY, video: {} };
  near(feedPhotos([video], 300, 3)[0].height, 450);
  near(feedPhotos([{ width: 1080, height: 1620, video: {} }], 300, 3)[0].width, 300);
  assert.deepEqual(feedPhotos([video, STORY], 303, 3), feedPhotos([STORY, STORY], 303, 3));
});
