/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { inTurn } from './in-turn.ts';

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

test('respeita o limite e devolve na ordem', async () => {
  let now = 0;
  let peak = 0;
  const made = await inTurn([5, 1, 4, 2, 3], 2, async (n, i) => {
    now += 1;
    peak = Math.max(peak, now);
    await wait(n);
    now -= 1;
    return `${i}:${n}`;
  });
  assert.deepEqual(made, ['0:5', '1:1', '2:4', '3:2', '4:3']);
  assert.equal(peak, 2);
  assert.deepEqual(await inTurn([], 3, async () => 1), []);
});

test('a primeira que falha para a fila', async () => {
  const seen: number[] = [];
  await assert.rejects(inTurn([1, 2, 3, 4, 5, 6], 2, async (n) => {
    seen.push(n);
    await wait(1);
    if (n === 1) throw new Error('não deu');
  }), /não deu/);
  assert.ok(seen.length <= 3);
});
