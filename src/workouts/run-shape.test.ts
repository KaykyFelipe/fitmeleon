import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Point } from '../lib/geo.ts';
import { routeShape, taper } from './run-shape.ts';

const DEGREE = 111_195;
const size = { width: 360, height: 240, pad: 40 };
/** Quadrado de `side` metros, com um ponto a cada 10 m. */
function square(side: number): Point[] {
  const n = side / 10;
  const steps = [[1, 0], [0, 1], [-1, 0], [0, -1]].flatMap((d) => Array.from({ length: n }, () => d));
  let [x, y] = [0, 0];
  const lngDegree = DEGREE * Math.cos((23.5 * Math.PI) / 180);
  return [[0, 0], ...steps].map(([dx, dy]) => {
    x += dx * 10;
    y += dy * 10;
    return { lat: -23.5 + y / DEGREE, lng: -46.6 + x / lngDegree };
  });
}

test('sem pontos não há desenho; com um só, há largada', () => {
  assert.equal(routeShape([], size), null);
  const one = routeShape([[{ lat: -23.5, lng: -46.6 }]], size);
  assert.deepEqual(one?.end, { x: 180, y: 120 });
  assert.ok(one?.curl.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
});

test('cabe no quadro, no meio e sem esticar', () => {
  const shape = routeShape([square(1000)], size)!;
  const [xs, ys] = [shape.lines[0].map((p) => p.x), shape.lines[0].map((p) => p.y)];
  const [w, h] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  assert.ok(Math.abs(w - 160) < 1 && Math.abs(h - 160) < 1, `veio ${w} × ${h}`);
  assert.ok(Math.abs((Math.max(...xs) + Math.min(...xs)) / 2 - 180) < 1);
  // O norte fica para cima: a volta começa embaixo.
  assert.ok(shape.lines[0][0].y > 199);
});

test('corrida curta não enche a tela', () => {
  const xs = routeShape([square(20)], size)!.lines[0].map((p) => p.x);
  assert.ok(Math.max(...xs) - Math.min(...xs) < 25);
});

test('marcas: uma por quilômetro e, nas longas, de cinco em cinco', () => {
  assert.deepEqual(routeShape([square(990)], size)!.marks.map((m) => m.km), [1, 2, 3]);
  assert.deepEqual(routeShape([square(4000)], size)!.marks.map((m) => m.km), [5, 10, 15]);
});

test('caracol termina na largada, e a cauda engrossa', () => {
  const shape = routeShape([square(1000)], size)!;
  const tip = shape.curl[shape.curl.length - 1];
  assert.ok(Math.hypot(tip.x - shape.lines[0][0].x, tip.y - shape.lines[0][0].y) < 0.01);
  const pieces = taper(shape, 3, 8);
  assert.ok(pieces.length >= 9 && pieces.length <= 12);
  pieces.forEach((p, i) => assert.ok(i === 0 || p.width >= pieces[i - 1].width));
  assert.ok(pieces[0].width < 4 && pieces[pieces.length - 1].width > 7);
});

test('percurso com pausa vira dois trechos', () => {
  const route = square(1000);
  const shape = routeShape([route.slice(0, 150), route.slice(200)], size)!;
  assert.equal(shape.lines.length, 2);
  assert.ok(taper(shape, 3, 8).every((p) => p.d.startsWith('M')));
});
