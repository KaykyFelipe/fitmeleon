import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ALARM_IDS, ALARMS, byDay, checkOf, daysToFill, FREE, GB, pointsOf, policyOf, sizeText, spanText, testPolicy } from './limites.ts';

const at = (d: number, h: number) => new Date(2026, 11, d, h);
const point = (d: number, value: number, h = 12) => ({ from: at(d, h - 1), to: at(d, h), value });

test('os pontos do Google vêm do mais novo ao mais antigo e saem na ordem', () => {
  const all = pointsOf([
    { interval: { startTime: '2026-12-30T11:00:00Z', endTime: '2026-12-30T12:00:00Z' }, value: { int64Value: '7' } },
    { interval: { endTime: '2026-12-29T12:00:00Z' }, value: { doubleValue: 2.5 } },
  ]);
  assert.deepEqual(all.map((p) => p.value), [2.5, 7]);
  assert.deepEqual(pointsOf(undefined), []);
});

test('o uso soma no dia, e o tamanho repete o último medido', () => {
  const points = [point(28, 10), point(28, 5, 20), point(30, 3)];
  assert.deepEqual(byDay(points, at(30, 15), 3, 'sum').map((d) => d.count), [15, 0, 3]);
  assert.deepEqual(byDay(points, at(30, 15), 3, 'last').map((d) => d.count), [5, 5, 3]);
  assert.deepEqual(byDay([{ from: at(29, 23), to: at(30, 0), value: 4 }], at(30, 15), 2, 'sum').map((d) => d.count), [4, 0]);
});

test('a previsão só existe quando o banco cresce', () => {
  assert.equal(daysToFill([point(20, 100), point(30, 200)], 400), 20);
  assert.equal(daysToFill([point(20, 200), point(30, 200)], 400), null);
  assert.equal(daysToFill([point(30, 200)], 400), null);
  assert.equal(daysToFill([point(20, 300), point(30, 500)], 400), 0);
});

test('tamanhos e prazos em português', () => {
  assert.deepEqual([0, 900, 1536, 300 * 1024 ** 2, 1.25 * GB].map(sizeText), ['0 B', '900 B', '1,5 KB', '300 MB', '1,3 GB']);
  assert.deepEqual([0, 1, 45, 90, 2000].map(spanText), ['menos de um dia', 'cerca de 1 dia', 'cerca de 45 dias', 'cerca de 3 meses', 'mais de dois anos']);
});

test('todo alerta cabe nos limites do Cloud Monitoring', () => {
  for (const id of ALARM_IDS) {
    const p = policyOf(id, 'prova', ['canal']);
    assert.equal(p.userLabels.alerta, id);
    assert.ok(p.documentation.content.includes(ALARMS[id].todo));
    assert.ok(p.conditions.length >= 1 && p.conditions.length <= 6);
    for (const { conditionThreshold: c } of p.conditions) {
      const [window, lasting] = [parseInt(c.aggregations[0].alignmentPeriod, 10), parseInt(c.duration, 10)];
      assert.ok(window >= 60 && window % 60 === 0 && lasting % 60 === 0);
      assert.ok(window + lasting <= 25 * 3600);
      assert.ok(c.filter.length <= 2048 && c.filter.includes('resource.type='));
    }
  }
  assert.ok(policyOf('down', 'prova', []).conditions[0].conditionThreshold.filter.includes('check_id="prova"'));
  assert.equal(policyOf('full', '', []).conditions[0].conditionThreshold.thresholdValue, FREE.stored * 0.8);
  assert.equal(testPolicy(['c']).conditions[0].conditionThreshold.thresholdValue, 0);
  assert.ok(checkOf('demo').selectedRegions.length >= 3);
});
