import assert from 'node:assert/strict';
import { test } from 'node:test';

import { drawnBy, rubber, shiftOf, SLOT, TRIGGER } from './pull.ts';

test('o elástico anda menos que o dedo e nunca volta', () => {
  assert.equal(rubber(-20, 800), 0);
  let before = 0;
  for (let finger = 10; finger <= 800; finger += 10) {
    const now = rubber(finger, 800);
    assert.ok(now > before && now < finger);
    before = now;
  }
});

test('um puxão de menos de um quarto da tela já atualiza', () => {
  for (const height of [667, 852, 956]) assert.ok(rubber(height * 0.25, height) > TRIGGER);
});

test('o desenho começa vazio e termina junto com o ponto de soltar', () => {
  assert.equal(drawnBy(0), 0);
  assert.equal(drawnBy(8), 0);
  assert.ok(drawnBy(40) > 0.3 && drawnBy(40) < 0.7);
  assert.equal(drawnBy(TRIGGER), 1);
  assert.equal(drawnBy(300), 1);
});

test('no topo, o vão fecha até o fim', () => {
  assert.equal(shiftOf(SLOT, SLOT, 0), SLOT);
  assert.equal(shiftOf(0, SLOT, 0), 0);
});

test('quem já desceu a página não vê o texto pular quando o vão fecha', () => {
  const seen = (hold: number, offset: number) => shiftOf(hold, SLOT, offset) - offset;
  assert.equal(seen(SLOT, 400), seen(0, 400));
  // Voltando ao topo, a página chega antes e para, em vez de passar do lugar.
  assert.equal(seen(0, SLOT), 0);
  assert.equal(seen(0, 30), 0);
  assert.equal(seen(0, 0), 0);
});
