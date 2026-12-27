import assert from 'node:assert/strict';
import test from 'node:test';

import { formatDate, formatDay, formatLongDay, formatNumber } from './format.ts';

test('o número sai igual ao do sistema, em português', () => {
  const some = [0, 1, 7, 10, 999, 1000, 1234, 12345.678, 1234567.5, 0.5, 0.05, 0.005, 1.005, 2.675, 72.35, 99.95, 999.95, 999.9996, -3, -72.25, -1234.5, 1e-7];
  for (let i = 0; i < 4000; i++) some.push(i / 8, i * 0.1, i * 2.5 * 0.45359237, i * 37.77);
  for (const n of some)
    for (const [max, min] of [[3, 0], [2, 0], [1, 0], [0, 0], [2, 2], [1, 1]] as const) {
      const system = n.toLocaleString('pt-BR', { maximumFractionDigits: max, minimumFractionDigits: min });
      assert.equal(formatNumber(n, max, min), system, `${n} com ${min} a ${max} casas`);
    }
});

test('zero nunca sai negativo', () => {
  assert.equal(formatNumber(-0.04, 1), '0');
  assert.equal(formatNumber(-0), '0');
});

test('as datas saem iguais às do sistema, o ano inteiro', () => {
  for (let i = 0; i < 366; i++) {
    const day = new Date(2028, 0, 1 + i, 12);
    assert.equal(formatDate(day), day.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' }));
    assert.equal(formatDay(day), day.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }));
    assert.equal(formatDay(day, true), day.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }));
    const [weekday, rest] = day.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).split(', ');
    assert.equal(formatLongDay(day), `${weekday![0]!.toUpperCase()}${weekday!.slice(1).replace('-feira', '')}, ${rest}`);
  }
});
