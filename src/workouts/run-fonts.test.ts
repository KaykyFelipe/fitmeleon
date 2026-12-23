import assert from 'node:assert/strict';
import { test } from 'node:test';

import { finishedFonts, liveFonts, MIN_FONT } from './run-fonts.ts';

/** Do primeiro quadro, ainda sem medida, até um tablet deitado. */
const WINDOWS = [[0, 0], [1, 1], [240, 320], [320, 568], [360, 780], [390, 844], [844, 390], [1280, 800]];

test('nenhuma letra fica com tamanho zero: o Android fecha o app', () => {
  for (const [width, height] of WINDOWS) {
    for (const [km, time] of [['0,00', '0:00'], ['12,16', '1:13:23'], ['100,00', '10:00:00']]) {
      const sizes = [...Object.values(liveFonts({ width, height }, km, time)), ...Object.values(finishedFonts(width, [km, time, '6:02']))];
      for (const size of sizes) assert.ok(Number.isFinite(size) && size >= MIN_FONT, `${size} em ${width} × ${height}, ${km} km`);
    }
  }
});

test('os números da corrida cabem na largura', () => {
  const room = (width: number) => Math.min(width, 560) - 48;
  for (const width of [320, 360, 390, 430]) {
    const { big, small } = liveFonts({ width, height: 844 }, '12,16', '1:13:23');
    assert.ok(big * 0.6 * 4.5 + 58 <= room(width) + 0.01, `distância em ${width}`);
    assert.ok(small <= room(width) * 0.077 + 0.01, `tempo em ${width}`);
  }
  assert.equal(liveFonts({ width: 430, height: 900 }, '0,00', '0:00').small, 29);
});
