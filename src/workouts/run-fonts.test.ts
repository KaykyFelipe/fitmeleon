import assert from 'node:assert/strict';
import { test } from 'node:test';

import { finishedFonts, liveFonts, MIN_FONT } from './run-fonts.ts';

/** Do primeiro quadro, ainda sem medida, até um tablet deitado. */
const WINDOWS = [[0, 0], [1, 1], [240, 320], [320, 568], [360, 780], [390, 844], [844, 390], [1280, 800]];

test('nenhuma letra fica com tamanho zero: o Android fecha o app', () => {
  for (const [width, height] of WINDOWS) {
    for (const [km, time] of [['0,00', '0:00'], ['12,16', '1:13:23'], ['100,00', '10:00:00']]) {
      const sizes = [...Object.values(liveFonts({ width, height }, km, '--', time)), ...Object.values(finishedFonts(width, [km, time, '6:02']))];
      for (const size of sizes) assert.ok(Number.isFinite(size) && size >= MIN_FONT, `${size} em ${width} × ${height}, ${km} km`);
    }
  }
});

test('os números da corrida cabem na largura', () => {
  for (const width of [320, 360, 390, 430]) {
    const half = (width - 44 - 16) / 2;
    const { big, small } = liveFonts({ width, height: 844 }, '100,25', `12'34"`, '10:13:23');
    assert.ok(big * 0.62 * 5.5 <= half + 0.01, `distância em ${width}`);
    assert.ok(small * 0.62 * 8 <= half + 0.01, `tempo em ${width}`);
  }
  assert.equal(liveFonts({ width: 430, height: 900 }, '0,00', '--', '0:00').big, 60);
});
