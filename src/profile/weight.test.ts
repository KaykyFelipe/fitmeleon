/// <reference types="node" />
// Testes do registro de peso. Rode com: npm run test:unit
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { periodOf } from './panel.ts';
import { changeText, mergeStart, toKg, toUnit, weightPoints, weightScale, weightText, type Weight } from './weight.ts';

// Terça-feira.
const now = new Date(2026, 11, 22, 15);
const w = (day: string, weightKg: number): Weight => ({ day, weightKg });

test('o peso aparece com uma casa, na unidade da pessoa', () => {
  assert.equal(weightText(72.4, 'kg'), '72,4 kg');
  assert.equal(weightText(72, 'kg'), '72 kg');
  assert.equal(weightText(72.4, 'lb'), '159,6 lb');
});

test('ir para quilos e voltar não muda o número digitado em libras', () => {
  for (let lb = 80; lb < 550; lb += 0.1) {
    const typed = Math.round(lb * 10) / 10;
    assert.equal(toUnit(toKg(typed, 'lb'), 'lb'), typed);
  }
});

test('a diferença bate com os dois números da tela', () => {
  assert.equal(changeText(71.2, 72.4, 'kg'), '−1,2 kg');
  assert.equal(changeText(72.4, 72, 'kg'), '+0,4 kg');
  // 72,04 e 71,96 aparecem como 72.
  assert.equal(changeText(72.04, 71.96, 'kg'), 'igual');
});

test('o peso do começo entra na ordem e perde para um registro do mesmo dia', () => {
  const start = { ...w('2026-12-01', 75), start: true };
  assert.deepEqual(mergeStart([w('2026-12-10', 74), w('2026-11-20', 76)], start).map((e) => e.weightKg), [76, 75, 74]);
  assert.deepEqual(mergeStart([w('2026-12-01', 74.5)], start), [w('2026-12-01', 74.5)]);
  assert.deepEqual(mergeStart([], null), []);
});

test('em 4 semanas há um ponto por dia, no lugar do tempo que passou', () => {
  const points = weightPoints([w('2026-11-01', 80), w('2026-12-02', 75), w('2026-12-07', 74), w('2026-12-22', 73)], periodOf('4s', now));
  assert.deepEqual(points.map((p) => p.weightKg), [75, 74, 73]);
  assert.deepEqual(points.map((p) => p.pos), [0, 0.25, 1]);
});

test('em 12 semanas e 12 meses, o ponto é a média', () => {
  const entries = [w('2026-11-30', 75), w('2026-12-14', 74), w('2026-12-20', 73)];
  assert.deepEqual(weightPoints(entries, periodOf('12s', now)).map((p) => [p.weightKg, p.count, p.pos]), [[75, 1, 0], [73.5, 2, 1]]);
  assert.deepEqual(weightPoints(entries, periodOf('12m', now)).map((p) => [p.weightKg, p.count]), [[75, 1], [73.5, 2]]);
});

test('um registro só fica no meio e nenhum dá lista vazia', () => {
  assert.equal(weightPoints([w('2026-12-22', 73)], periodOf('4s', now))[0].pos, 0.5);
  assert.deepEqual(weightPoints([], periodOf('4s', now)), []);
});

test('a escala não exagera variação pequena e cobre todos os pontos', () => {
  const scale = (...kg: number[]) => weightScale(kg.map((weightKg) => ({ weightKg, count: 1, pos: 0, span: { from: now, to: now } })), 'kg');
  assert.deepEqual(scale(82.3), [80, 82, 84]);
  assert.deepEqual(scale(82.3, 82.8), [80, 82, 84, 86]);
  for (const [a, b] of [[70, 78], [74.9, 75.1], [50, 90]]) {
    const lines = scale(a, b);
    assert.ok(lines[0] <= a && lines[lines.length - 1] >= b && lines.length <= 5);
  }
});
