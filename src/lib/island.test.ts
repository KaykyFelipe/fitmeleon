/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { holeSpot, islandSpot } from './island.ts';

test('no iPhone, o nome fica no meio da ilha ou do recorte, e some onde não há nenhum dos dois', () => {
  // [largura, área do relógio, centro da ilha ou do recorte]
  for (const [width, top, center] of [[393, 59, 29.7], [430, 59, 29.7], [402, 62, 32.4], [440, 62, 32.4], [390, 47, 16], [428, 47, 16], [375, 50, 17], [375, 44, 15], [414, 48, 16]]) {
    const spot = islandSpot(width, top);
    assert.ok(spot && Math.abs(spot.y - center) < 2.5 && spot.x === width / 2, `${width} × ${top}`);
  }
  // iPhone 14 Pro com "Zoom da Tela": a ilha encolhe junto.
  const zoomed = islandSpot(320, 48)!;
  assert.ok(Math.abs(zoomed.y - 24.2) < 1 && zoomed.width < 80);
  for (const top of [0, 20, 24]) assert.equal(islandSpot(375, top), null);
});

test('no Android, o rosto cabe no furo da câmera', () => {
  // Contorno do furo mesmo, e retângulo que vem desde a borda da tela.
  assert.deepEqual(holeSpot({ x: 180, y: 12, width: 25, height: 25 }), { x: 192.5, y: 24.5, width: 17, words: false });
  assert.deepEqual(holeSpot({ x: 180, y: 0, width: 25, height: 37 }), { x: 192.5, y: 24.5, width: 17, words: false });
  assert.deepEqual(holeSpot({ x: 100, y: 0, width: 160, height: 30 }), { x: 180, y: 15, width: 96, words: true });
});
