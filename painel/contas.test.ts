import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addMonths, topOf, untilOf, weeks, groupReports, termEnd } from './contas.ts';

const NOW = new Date(2026, 11, 30, 15, 0);

test('mensal, anual, vitalício e até uma data', () => {
  assert.deepEqual(untilOf('month', NOW), new Date(2027, 0, 30, 15, 0));
  assert.deepEqual(untilOf('year', NOW), new Date(2027, 11, 30, 15, 0));
  assert.equal(untilOf('lifetime', NOW), null);
  assert.deepEqual(untilOf('custom', NOW, '2026-12-30'), new Date(2026, 11, 30, 23, 59, 59));
  assert.equal(untilOf('custom', NOW, '2026-12-29'), undefined);
  assert.equal(untilOf('custom', NOW, ''), undefined);
});

test('o mês curto não pula para o seguinte', () => {
  assert.deepEqual(addMonths(new Date(2027, 0, 31), 1), new Date(2027, 1, 28));
  assert.deepEqual(addMonths(new Date(2028, 1, 29), 12), new Date(2029, 1, 28));
});

test('as semanas começam na segunda e se encostam', () => {
  const all = weeks(NOW, 12);
  assert.equal(all.length, 12);
  assert.deepEqual(all[11], { from: new Date(2026, 11, 28), to: new Date(2027, 0, 4) });
  all.slice(1).forEach((w, i) => assert.deepEqual(w.from, all[i].to));
});

test('o alto do gráfico cobre o maior número e divide ao meio', () => {
  assert.deepEqual([0, 3, 5, 12, 47, 100, 950].map(topOf), [4, 4, 6, 20, 60, 100, 1000]);
});

test('a suspensão dura 7 ou 30 dias, até o fim de uma data, ou não tem prazo', () => {
  const now = new Date(2026, 11, 30, 15);
  assert.deepEqual(termEnd('week', now), new Date(2027, 0, 6, 15));
  assert.deepEqual(termEnd('month', now), new Date(2027, 0, 29, 15));
  assert.equal(termEnd('never', now), null);
  assert.equal(termEnd('custom', now, '2026-12-29'), undefined);
  assert.deepEqual(termEnd('custom', now, '2027-01-02'), new Date(2027, 0, 2, 23, 59, 59));
});

test('denúncias do mesmo post ficam juntas, e a do comentário dele não se mistura', () => {
  const r = (id: string, postId: string, commentId: string, h: number) => ({ id, postId, commentId, at: new Date(2026, 0, 1, h) });
  const groups = groupReports([r('a', 'p', '', 1), r('b', 'p', 'c', 2), r('c', 'p', '', 5), r('d', 'q', '', 3)]);
  assert.deepEqual(groups.map((g) => g.map((x) => x.id)), [['c', 'a'], ['d'], ['b']]);
});
