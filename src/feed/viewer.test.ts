import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bareOf, jumpOf, jumpTo, keepIn, miniOf, nextRate, placeOf, rateText, turnedScale, zoomAt } from './viewer.ts';

const SCREEN = { width: 393, height: 852 };
const [TOP, FOOT, LAST] = [59, 152, 94];
const place = (ratio: number) => placeOf(ratio, SCREEN, TOP, FOOT, LAST);
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.01, `veio ${a}, e não ${b}`);

const RATIOS = [0.3, 9 / 19.5, 9 / 16, 0.8, 1, 16 / 9, 4];

test('toda foto ocupa a largura, sem preto dos lados, e não cobre a hora nem a última linha', () => {
  for (const ratio of RATIOS) {
    const p = place(ratio);
    assert.deepEqual([p.x, p.width], [0, SCREEN.width]);
    assert.ok(p.y >= TOP);
    // A que quase cabe pode passar um fio da linha, para ficar inteira.
    assert.ok(p.y + p.height <= SCREEN.height - LAST + 21, `${ratio}: vai até ${p.y + p.height}`);
  }
});

test('a 9:16 fica inteira; só a mais comprida é cortada, e aparece inteira sem os botões', () => {
  near(place(9 / 16).height, (SCREEN.width * 16) / 9);
  near(place(9 / 16).y, TOP);
  // A que cabe acima dos botões fica no meio desse espaço.
  const square = place(1);
  near(square.y - TOP, SCREEN.height - FOOT - square.y - square.height);
  for (const ratio of RATIOS) near(SCREEN.width / bareOf(place(ratio), ratio, SCREEN).height, ratio);
  const print = bareOf(place(9 / 19.5), 9 / 19.5, SCREEN);
  assert.ok(place(9 / 19.5).height < print.height);
  near(print.y + print.height / 2, SCREEN.height / 2);
  assert.deepEqual(bareOf(place(1), 1, SCREEN), place(1));
});

test('ampliar mantém o ponto tocado embaixo do dedo', () => {
  const p = place(0.8);
  const finger = { x: 100, y: 300 };
  const shift = zoomAt(p, { x: 0, y: 0 }, 1, 2.5, finger, finger);
  const [cx, cy] = [p.x + p.width / 2, p.y + p.height / 2];
  near(cx + shift.x + (finger.x - cx) * 2.5, finger.x);
  near(cy + shift.y + (finger.y - cy) * 2.5, finger.y);
});

test('ampliada, a borda da foto não entra na tela, e o lado que cabe volta ao lugar', () => {
  const p = place(9 / 16);
  const s = keepIn(p, { x: 5000, y: -5000 }, 2, SCREEN);
  near(p.x + p.width / 2 + s.x - p.width, 0);
  near(p.y + p.height / 2 + s.y + p.height, SCREEN.height);
  assert.deepEqual(keepIn(p, { x: 40, y: 40 }, 1, SCREEN), { x: 0, y: 0 });
  assert.equal(keepIn(place(16 / 9), { x: 0, y: 200 }, 2, SCREEN).y, 0);
});

test('o vídeo deitado ocupa a tela no comprido, sem passar dela', () => {
  const p = place(16 / 9);
  const scale = turnedScale(p, SCREEN);
  assert.ok(p.width * scale <= SCREEN.height + 0.01 && p.height * scale <= SCREEN.width + 0.01);
  near(Math.max((p.width * scale) / SCREEN.height, (p.height * scale) / SCREEN.width), 1);
});

test('com os comentários abertos, a foto inteira cabe entre a hora e a folha', () => {
  const edge = SCREEN.height * 0.34;
  for (const ratio of [9 / 19.5, 9 / 16, 1, 16 / 9]) {
    const p = place(ratio);
    const { y, scale } = miniOf(p, TOP, edge);
    const middle = p.y + p.height / 2 + y;
    assert.ok(middle - (p.height * scale) / 2 >= TOP + 9.9 && middle + (p.height * scale) / 2 <= edge - 9.9, `${ratio}`);
    assert.ok(scale <= 1);
  }
});

test('dois toques: esquerda volta 10 segundos, direita avança, o meio não anda', () => {
  assert.deepEqual([0.1, 0.5, 0.9].map(jumpOf), [-10, 0, 10]);
  assert.equal(jumpTo(4, -10, 13), 0);
  assert.equal(jumpTo(2, 10, 30), 12);
  assert.equal(jumpTo(8, 10, 13), 12.8);
});

test('a velocidade dá a volta', () => {
  assert.deepEqual([1, 1.25, 1.5, 2].map(nextRate), [1.25, 1.5, 2, 1]);
  assert.equal(rateText(1.25), '1,25x');
});
