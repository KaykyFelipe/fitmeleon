import assert from 'node:assert/strict';
import { test } from 'node:test';

import { AT_REST, CYCLE, moveAt, moveFrames, paceAt, type MoveKind } from './move-time.ts';

const KINDS: MoveKind[] = [{}, { long: true }, { down: true }];
const STEPS = 14_000;
const walk = (kind: MoveKind) => Array.from({ length: STEPS + 1 }, (_, i) => moveAt((i / STEPS) % 1, kind));

test('o movimento começa parado na primeira pose e vai até a última', () => {
  for (const kind of KINDS) {
    const path = walk(kind);
    assert.equal(moveAt(0, kind), 0);
    assert.equal(moveAt(AT_REST * 0.99, kind), 0);
    assert.equal(Math.max(...path), 1);
    assert.ok(Math.min(...path) >= 0);
  }
});

test('nada salta: nem no meio da repetição nem quando o relógio recomeça', () => {
  for (const kind of KINDS) {
    const path = walk(kind);
    const jump = Math.max(...path.slice(1).map((p, i) => Math.abs(p - path[i])));
    assert.ok(jump < 0.0025, `andou ${jump} em um milissegundo`);
  }
});

test('a força é mais rápida que a volta, dos dois lados', () => {
  const rising = (kind: MoveKind) => {
    const path = walk(kind).slice(0, STEPS / 5);
    return path.filter((p, i) => i > 0 && p > path[i - 1]).length / path.filter((p, i) => i > 0 && p < path[i - 1]).length;
  };
  assert.ok(rising({}) < 0.8);
  assert.ok(rising({ down: true }) > 1.25);
});

test('o que anda em círculo segue sempre em frente e fecha a volta junto com o relógio', () => {
  for (const turns of [4, 9, 16, 22]) {
    assert.equal(moveAt(0, { turns }), 0);
    assert.ok(moveAt(0.01, { turns }) > 0);
    assert.ok(moveAt(0.9999, { turns }) > 0.99);
  }
});

test('a linha do tempo do Android tem os mesmos quadros, na mesma hora', () => {
  const read = (text: string) => [...text].map((c) => c.charCodeAt(0) - 48);
  for (const [kind, frames] of [[{}, 31], [{ down: true }, 31], [{ long: true }, 46]] as [MoveKind, number][]) {
    const line = read(moveFrames(frames, kind));
    assert.deepEqual([line[0], Math.max(...line), line.length], [0, frames - 1, Math.round((CYCLE / 1000 / (kind.long ? 3 : 5)) * 60)]);
    line.forEach((at, i) => assert.equal(at, Math.round(moveAt((i / 60) * (1000 / CYCLE), kind) * (frames - 1))));
    // De um passo para o outro, nunca pula mais de dois quadros, nem quando recomeça.
    assert.ok(line.every((at, i) => Math.abs(at - line[(i + 1) % line.length]) <= 2));
  }
  // Em círculo, uma volta inteira: do último quadro ele emenda no primeiro.
  const run = read(moveFrames(24, { turns: 16 }));
  assert.deepEqual([run[0], run.at(-1), run.length], [0, 23, 53]);
});

test('o gesto de esporte segue o próprio ritmo e não passa do fim', () => {
  assert.deepEqual([0, 0.3, 0.6, 0.99, 1].map((p) => paceAt(p, '0012')), [0, 0, 1, 2, 2]);
});
