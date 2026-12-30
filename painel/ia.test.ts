import assert from 'node:assert/strict';
import { test } from 'node:test';

import { changes, dollars, FIRST, perThousand, settingsOf, type Settings } from './ia.ts';

test('sem nada salvo, a IA fica desligada, com as escolhas iniciais', () => {
  assert.deepEqual(settingsOf(undefined), FIRST);
  assert.equal(FIRST.access, 'off');
});

test('o que estiver errado no banco volta para a escolha inicial', () => {
  const read = settingsOf({ access: 'todos', photo: { model: 'toString', effort: 'high' }, diet: null, photosPlus: -1, photosPro: 60, cap: 2.5 });
  assert.deepEqual(read, { ...FIRST, photo: { model: 'haiku', effort: 'high' }, photosPro: 60 });
});

test('o custo de mil pedidos segue a tabela de preços', () => {
  assert.deepEqual((['haiku', 'sonnet', 'opus'] as const).map((m) => dollars(perThousand('photo', m))), ['US$ 0,80', 'US$ 16', 'US$ 32']);
  assert.equal(dollars(perThousand('diet', 'sonnet')), 'US$ 70');
});

test('o Registro diz só o que mudou e cabe no limite do banco', () => {
  assert.equal(changes(FIRST, FIRST), '');
  assert.equal(changes(FIRST, { ...FIRST, access: 'owners', cap: 10 }), 'Só os donos. Teto: US$ 10');
  const job = { model: 'sonnet', effort: 'xhigh' } as const;
  const all: Settings = { access: 'owners', photo: job, diet: job, training: job, photosPlus: 500, photosPro: 499, cap: 1000 };
  assert.ok(changes(FIRST, all).length <= 200, String(changes(FIRST, all).length));
});
