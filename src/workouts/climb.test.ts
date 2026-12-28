import assert from 'node:assert/strict';
import { test } from 'node:test';

import { climb, elevationOf, heightOf, level, newClimb, type Climb } from './climb.ts';

const STEP = 5;
/** Anda `meters` metros, um passo a cada 5, com a altura dada em cada ponto. */
function walk(meters: number, height: (x: number) => number, error: number | null = 3, from: Climb = newClimb()): Climb {
  let c = from;
  for (let x = STEP; x <= meters; x += STEP) c = climb(c, height(x), error, STEP, 100);
  return c;
}
const gain = (c: Climb, meters: number) => elevationOf(c, meters, null)?.gain ?? NaN;
/** Balanço do GPS: várias ondas lentas e fora de passo, sempre as mesmas. */
const sway = (size: number) => (x: number) => size * (0.6 * Math.sin(x / 90) + 0.4 * Math.sin(x / 37 + 1));

test('no plano, o balanço do GPS não vira subida', () => {
  assert.equal(gain(walk(8000, (x) => 740 + sway(3)(x)), 8000), 0);
});

test('uma subida de 100 m conta perto de 100 m, com o balanço e tudo', () => {
  const g = gain(walk(8000, (x) => 700 + x / 80 + sway(3)(x)), 8000);
  assert.ok(Math.abs(g - 100) <= 5, `veio ${g}`);
});

test('descida não conta, e cada subida soma', () => {
  assert.equal(gain(walk(4000, (x) => 800 - x / 50), 4000), 0);
  const hills = gain(walk(6400, (x) => 700 + 20 - 20 * Math.cos((x / 1600) * 2 * Math.PI)), 6400);
  assert.ok(Math.abs(hills - 160) <= 10, `veio ${hills}`);
});

test('a subida em andamento já aparece, sem esperar a descida', () => {
  assert.ok(gain(walk(1000, (x) => 700 + x / 20), 1000) > 40);
});

test('com o GPS pior, só conta subida maior', () => {
  const hill = (x: number) => 700 + Math.min(x, 400) / 50;
  assert.ok(gain(walk(1500, hill, 1.5), 1500) >= 6);
  assert.equal(gain(walk(1500, hill, 6), 1500), 0);
  assert.equal(gain(walk(1500, hill, null), 1500), 0, 'sem saber o erro, desconfia');
});

test('depois da pausa, a diferença de altura não é subida', () => {
  const before = walk(1000, (x) => 700 + x / 20);
  const after = walk(1000, () => 900, 3, level(before));
  assert.ok(Math.abs(gain(after, 2000) - gain(before, 1000)) <= 1, 'o que já subiu fica, e o elevador não soma');
});

test('elevação média: pela distância, e acima do nível do mar', () => {
  const c = walk(2000, (x) => (x <= 1500 ? 700 : 740));
  assert.equal(elevationOf(c, 2000, null)?.mean, 710);
  assert.equal(elevationOf(c, 2000, -4)?.mean, 714);
});

test('sem altura em pelo menos metade do caminho, não diz nada', () => {
  assert.equal(elevationOf(newClimb(), 5000, null), null);
  assert.equal(elevationOf(walk(1000, () => 700), 5000, null), null);
  assert.equal(elevationOf(walk(20, () => 700), 20, null), null, 'cedo demais');
  assert.equal(elevationOf(walk(1000, () => 700), 1000, null)?.gain, 0, 'plano é zero, e não vazio');
});

test('altura que o celular não sabe não vira nível do mar', () => {
  assert.equal(heightOf(0, 0), null, 'o Android manda zero');
  assert.equal(heightOf(0, null), null);
  assert.equal(heightOf(null, null), null);
  assert.equal(heightOf(740, -1), null, 'o iPhone manda erro negativo');
  assert.equal(heightOf(740, 45), null, 'erro grande demais');
  assert.deepEqual(heightOf(740.5, 4), { m: 740.5, error: 4 });
  assert.deepEqual(heightOf(740.5, 0), { m: 740.5, error: null }, 'zero de erro é não saber');
  assert.deepEqual(heightOf(-3.2, 5), { m: -3.2, error: 5 }, 'abaixo do mar existe');
});
