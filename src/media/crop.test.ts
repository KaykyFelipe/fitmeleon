import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fit, hit, inside, largest, pull, ratioOf, settle, slide, toImage, turned, turnRight, whole, zoom, type Crop } from './crop.ts';

const photo = { width: 1200, height: 1600 };
const near = (a: number, b: number, slack = 0.6) => assert.ok(Math.abs(a - b) <= slack, `${a} ~ ${b}`);

test('a imagem inteira é um corte que cabe', () => {
  assert.ok(inside(whole(photo), photo, 0));
  assert.ok(!inside(whole(photo), photo, 5));
});

test('inclinar diminui o corte, e voltar a zero devolve o inteiro', () => {
  const base = whole(photo);
  for (const angle of [-45, -12, 3, 30, 45]) {
    const c = settle(base, photo, angle);
    assert.ok(inside(c, photo, angle), String(angle));
    assert.ok(c.w < base.w);
    near(c.w / c.h, 0.75, 0.001);
  }
  assert.deepEqual(settle(base, photo, 0), base);
});

test('trocar de proporção parte sempre da imagem inteira', () => {
  const square = largest(photo, 1, 0);
  assert.deepEqual([square.w, square.h], [1200, 1200]);
  const wide = largest(photo, 16 / 9, 0, square);
  near(wide.w, 1200);
  // Depois de um corte pequeno, Original devolve a foto toda.
  const small: Crop = { cx: 200, cy: 200, w: 100, h: 100 };
  assert.deepEqual(largest(photo, ratioOf('original', photo), 0, small), whole(photo));
});

test('arrastar e ampliar não saem da imagem', () => {
  const c = zoom(whole(photo), 0.5, photo, 0);
  assert.deepEqual([c.w, c.h], [600, 800]);
  assert.equal(slide(c, 9999, 0, photo, 0).cx, 300);
  assert.equal(slide(c, -9999, 0, photo, 0).cx, 900);
  assert.ok(inside(slide(c, 700, -900, photo, 20), photo, 20));
  assert.deepEqual(zoom(c, 50, photo, 0), whole(photo));
});

test('puxar um canto deixa o oposto parado e para na borda', () => {
  const c: Crop = { cx: 600, cy: 800, w: 600, h: 800 };
  const p = pull(c, { x: 1, y: 1 }, -100, -200, photo, 0, null);
  assert.deepEqual([p.w, p.h, p.cx - p.w / 2, p.cy - p.h / 2], [500, 600, 300, 400]);
  const far = pull(c, { x: 1, y: 0 }, 5000, 0, photo, 0, null);
  near(far.cx + far.w / 2, 1200);
  near(far.cx - far.w / 2, 300);
  const kept = pull(c, { x: -1, y: -1 }, 100, 0, photo, 0, 0.75);
  near(kept.w / kept.h, 0.75, 0.001);
  const tilted = pull(settle(c, photo, 15), { x: 1, y: 1 }, 900, 900, photo, 15, null);
  assert.ok(inside(tilted, photo, 15));
  assert.ok(pull(c, { x: 1, y: 1 }, -5000, -5000, photo, 0, null).w > 50);
});

test('virar quatro vezes volta ao começo', () => {
  let c: Crop = { cx: 300, cy: 500, w: 200, h: 400 };
  let turns = 0;
  for (let i = 0; i < 4; i += 1) {
    c = turnRight(c, turned(photo, turns));
    turns += 1;
    assert.ok(inside(c, turned(photo, turns), 0));
  }
  assert.deepEqual(c, { cx: 300, cy: 500, w: 200, h: 400 });
});

test('o ponto tocado cai no lugar certo da foto original', () => {
  const box = { x: 0, y: 0, width: 300, height: 400 };
  assert.deepEqual(toImage({ x: 0, y: 0 }, { box, crop: whole(photo), angle: 0, turns: 0, size: photo }), { x: 0, y: 0 });
  // Virada para a direita, o canto de cima à esquerda mostra o canto de baixo à esquerda da original.
  const side = { x: 0, y: 0, width: 400, height: 300 };
  const spot = toImage({ x: 0, y: 0 }, { box: side, crop: whole(turned(photo, 1)), angle: 0, turns: 1, size: photo });
  near(spot.x, 0);
  near(spot.y, 1600);
  const back = toImage({ x: 400, y: 300 }, { box: side, crop: whole(turned(photo, 3)), angle: 0, turns: 3, size: photo });
  near(back.x, 0);
  near(back.y, 1600);
});

test('o quadro cabe no espaço, e o toque acha o texto girado', () => {
  assert.deepEqual(fit(1, { width: 300, height: 500 }), { x: 0, y: 100, width: 300, height: 300 });
  const spots = [{ id: 'a', x: 100, y: 100, width: 200, height: 20, turn: 90 }];
  assert.equal(hit({ x: 100, y: 180 }, spots, 0), 'a');
  assert.equal(hit({ x: 180, y: 100 }, spots, 0), null);
});
