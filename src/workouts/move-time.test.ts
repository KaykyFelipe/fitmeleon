import assert from 'node:assert/strict';
import { test } from 'node:test';

import { AT_REST, moveAt, type MoveKind } from './move-time.ts';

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
