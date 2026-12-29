import assert from 'node:assert/strict';
import { test } from 'node:test';

import { withdrawal } from './body-data.ts';

const days = (count: number) => Array.from({ length: count }, (_, i) => `dia-${i}`);

test('retirar a autorização apaga tudo em uma ida, com o registro da retirada junto', () => {
  assert.deepEqual(withdrawal(['2026-12-22', '2026-12-29'], [{ id: 'a', withdrawnAt: null }]), [
    { days: ['2026-12-22', '2026-12-29'], grants: ['a'], last: true },
  ]);
});

test('quem nunca registrou peso também retira', () => {
  assert.deepEqual(withdrawal([], [{ id: 'a', withdrawnAt: null }]), [{ days: [], grants: ['a'], last: true }]);
});

test('todas as autorizações abertas são retiradas, e as que já foram ficam como estão', () => {
  const [only] = withdrawal([], [{ id: 'a', withdrawnAt: { seconds: 1 } }, { id: 'b', withdrawnAt: null }, { id: 'c', withdrawnAt: undefined }]);
  assert.deepEqual(only.grants, ['b', 'c']);
});

test('anos de peso saem em várias idas, e a autorização só na última', () => {
  const all = days(1000);
  const trips = withdrawal(all, [{ id: 'a', withdrawnAt: null }]);
  assert.deepEqual(trips.flatMap((t) => t.days), all);
  // O banco aceita 500 gravações por vez: os pesos, os registros e o documento do corpo.
  for (const t of trips) assert.ok(t.days.length + t.grants.length + 1 <= 500);
  assert.deepEqual(trips.map((t) => t.last), [false, false, true]);
  assert.deepEqual(trips.map((t) => t.grants.length), [0, 0, 1]);
});
