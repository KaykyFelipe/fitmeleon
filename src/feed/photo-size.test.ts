/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { besides, coverOf, FEED_RATIO, feedPhotos, focusOf, positionOf, spareSide } from './photo-size.ts';

const STORY = { width: 900, height: 1600 };
const FRONT = { width: 1200, height: 1600 };
const WIDE = { width: 1600, height: 900 };
const EXACT = { width: 1080, height: 1350 };
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `${a} não é ${b}`);

test('toda foto sozinha tem o mesmo quadro 4:5, na largura do post', () => {
  const [size] = feedPhotos(1, 300, 600, 3);
  near(size.width, 300);
  near(size.height, 375);
});

test('duas fotos dividem a largura, cada uma em 4:5', () => {
  const [a, b] = feedPhotos(2, 303, 600, 3);
  assert.deepEqual(a, b);
  near(a.width, 150);
  near(a.width / a.height, FEED_RATIO);
});

test('em tela baixa, o quadro para na altura máxima sem mudar de formato', () => {
  const [size] = feedPhotos(1, 560, 280, 3);
  near(size.height, 280);
  near(size.width / size.height, FEED_RATIO);
  assert.deepEqual(feedPhotos(0, 300, 600, 3), []);
});

test('a foto em pé sobra para cima e para baixo; a deitada, para os lados', () => {
  assert.equal(spareSide(STORY), 'y');
  assert.equal(spareSide(FRONT), 'y');
  assert.equal(spareSide(WIDE), 'x');
  assert.equal(spareSide(EXACT), null);
  assert.equal(spareSide({ width: 0, height: 0 }), null);
});

test('a foto cobre o quadro inteiro, sem esticar', () => {
  const frame = { width: 320, height: 400 };
  for (const photo of [STORY, FRONT, WIDE, EXACT]) {
    const size = coverOf(photo, frame);
    assert.ok(size.width >= frame.width - 0.01 && size.height >= frame.height - 0.01);
    near(size.width / size.height, photo.width / photo.height);
  }
});

test('o ajuste vale para o lado que sobra, e sem ajuste aparece o meio', () => {
  assert.deepEqual(positionOf({ ...STORY, focus: 0.123 }), { left: '50%', top: '12.3%' });
  assert.deepEqual(positionOf({ ...WIDE, focus: 1 }), { left: '100%', top: '50%' });
  assert.deepEqual(positionOf(FRONT), { left: '50%', top: '50%' });
});

test('só vai para o post o ajuste que muda alguma coisa', () => {
  assert.deepEqual(focusOf(STORY), {});
  assert.deepEqual(focusOf({ ...STORY, focus: 0.5 }), {});
  assert.deepEqual(focusOf({ ...EXACT, focus: 0.2 }), {});
  assert.deepEqual(focusOf({ ...STORY, focus: 0.12345 }), { focus: 0.123 });
  assert.deepEqual(focusOf({ ...STORY, focus: -0.2 }), { focus: 0 });
});

test('a foto tocada diz onde está a do lado', () => {
  const [a] = feedPhotos(2, 303, 600, 3);
  const second = { x: 60 + a.width + 3, y: 200, ...a };
  const [left, right] = besides(second, 2, 1, 3);
  near(left.x, 60);
  assert.deepEqual(right, second);
});
