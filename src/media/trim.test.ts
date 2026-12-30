import assert from 'node:assert/strict';
import { test } from 'node:test';

import { clock, firstTrim, MAX_VIDEO_S, moveBoth, moveEnd, moveStart, scrollStrip, spanOf } from './trim.ts';

test('vídeo curto vai inteiro, e o comprido começa com o máximo', () => {
  assert.deepEqual(firstTrim(12), { start: 0, end: 12 });
  assert.deepEqual(firstTrim(300), { start: 0, end: MAX_VIDEO_S });
  assert.equal(spanOf(12), 12);
  assert.equal(spanOf(300), 45);
});

test('o trecho nunca passa do máximo, nem some', () => {
  const s = { start: 10, end: 20, from: 0 };
  assert.equal(moveEnd(s, 999, 300, 45).end, 10 + MAX_VIDEO_S);
  assert.equal(moveEnd(s, -999, 300, 45).end, 11);
  assert.equal(moveStart(s, 999, 300, 45).start, 19);
  assert.equal(moveStart(s, -999, 300, 45).start, 0);
  assert.equal(moveStart({ start: 100, end: 120, from: 90 }, -999, 300, 45).start, 120 - MAX_VIDEO_S);
});

test('levar o trecho para a ponta corre a faixa, e tudo fica dentro do vídeo', () => {
  const s = moveBoth({ start: 10, end: 40, from: 0 }, 50, 300, 45);
  assert.deepEqual([s.start, s.end, s.from], [60, 90, 45]);
  const last = moveBoth(s, 999, 300, 45);
  assert.deepEqual([last.start, last.end, last.from], [270, 300, 255]);
  assert.equal(moveBoth(last, -999, 300, 45).from, 0);
  assert.equal(scrollStrip(last, -100, 300, 45).start, 270);
  assert.equal(scrollStrip(last, 999, 300, 45).from, 255);
});

test('um vídeo menor que o mínimo não quebra', () => {
  const s = moveEnd({ start: 0, end: 0.6, from: 0 }, -5, 0.6, 0.6);
  assert.deepEqual([s.start, s.end, s.from], [0, 0.6, 0]);
});

test('o relógio', () => assert.deepEqual([clock(7.2), clock(65), clock(-1)], ['0:07', '1:05', '0:00']));
