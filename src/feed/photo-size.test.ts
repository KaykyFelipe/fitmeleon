/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { feedPhotos, rowPhotos, rowStop, snugPhotos, wholePhotos } from './photo-size.ts';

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

test('no feed, o vídeo em pé perde só um pouco e ocupa a largura toda; o deitado e a dupla ficam inteiros', () => {
  const [story] = feedPhotos([{ ...STORY, video: {} }], 300, 3);
  near(story.width, 300);
  near(story.height, 450);
  // O corte nunca passa de 16% da altura, nem no print comprido.
  for (const video of [STORY, SCREEN, { width: 1200, height: 1600 }]) {
    const [size] = feedPhotos([{ ...video, video: {} }], 300, 3);
    assert.ok(size.height / (size.width / (video.width / video.height)) > 0.84);
    assert.ok(size.height <= 450.01 && size.width <= 300.01);
  }
  for (const video of [{ width: 1080, height: 1620 }, { width: 900, height: 900 }, { width: 1600, height: 900 }]) whole(feedPhotos([{ ...video, video: {} }], 300, 3)[0], video);
  assert.deepEqual(feedPhotos([{ ...STORY, video: {} }, STORY], 303, 3), feedPhotos([STORY, STORY], 303, 3));
});

test('no feed, dois prints ficam inteiros e dividem a coluna, como no X', () => {
  // Medido em um print do X: coluna de 1109, cada foto com 547 x 1185.
  const [a, b] = feedPhotos([SCREEN, SCREEN].map(() => ({ width: 1206, height: 2612 })), 1109, 13);
  assert.ok(Math.abs(a.width - 547) < 2 && Math.abs(a.height - 1185) < 3);
  assert.deepEqual(a, b);
});

test('de três em diante, as fotos ficam em fileira, na mesma altura e inteiras', () => {
  const many = [STORY, { width: 1200, height: 1600 }, SCREEN, STORY];
  const sizes = feedPhotos(many, 300, 3);
  sizes.forEach((s, i) => {
    near(s.height, sizes[0].height);
    whole(s, many[i]);
    assert.ok(s.width <= 300 * 0.92 + 0.01);
  });
  near(sizes[0].height, 368);
  near(feedPhotos([SCREEN, SCREEN, SCREEN], 300, 3)[0].height, 375);
});

test('na fileira, a deitada cabe na coluna, e a panorâmica não deixa as outras minúsculas', () => {
  const [land, tall] = rowPhotos([{ width: 1600, height: 900 }, STORY, STORY], 300, 375);
  near(land.width, 276);
  whole(land, { width: 16, height: 9 });
  whole(tall, STORY);
  assert.deepEqual(rowPhotos([WIDE, STORY, STORY], 300, 375)[1], tall);
});

test('a fileira anda até a foto pedida e para no fim', () => {
  const sizes = Array.from({ length: 5 }, () => ({ width: 200, height: 300 }));
  assert.equal(rowStop(sizes, 0, 3, 300), 0);
  assert.equal(rowStop(sizes, 2, 3, 300), 406);
  assert.equal(rowStop(sizes, 4, 3, 300), 712);
});

test('levantada da lista, a foto enche o quadro que já tinha', () => {
  for (const photos of [[SCREEN], [STORY], [WIDE], [SCREEN, STORY], [{ ...SCREEN, video: {} }]]) {
    const inFeed = feedPhotos(photos, 300, 4);
    const width = inFeed.reduce((all, s) => all + s.width, 4 * (inFeed.length - 1));
    snugPhotos(photos, width, 4).forEach((s, i) => {
      near(s.width, inFeed[i].width);
      near(s.height, inFeed[i].height);
    });
  }
});
