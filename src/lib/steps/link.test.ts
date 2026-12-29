import assert from 'node:assert/strict';
import { test } from 'node:test';

import { phoneOnly, toLink } from './link.ts';

test('lê o que estava ligado no aparelho', () => {
  assert.deepEqual(toLink('{"steps":"health","calories":true,"consentId":"a1"}'), { steps: 'health', calories: true, consentId: 'a1' });
  assert.deepEqual(toLink('{"steps":"phone","calories":false,"consentId":null}'), { steps: 'phone', calories: false, consentId: null });
});

test('sem nada ligado, ou com o texto estragado, é como nunca ter conectado', () => {
  for (const text of [null, '', 'null', '{', '{"steps":"outro"}', '{"steps":null,"calories":false}']) assert.equal(toLink(text), null, String(text));
});

test('sem app de saúde para ler, quem tinha conectado um fica sem nada ligado', () => {
  assert.deepEqual(phoneOnly({ steps: 'health', calories: true, consentId: 'a1' }), { steps: null, calories: false, consentId: 'a1' });
});

test('sem app de saúde para ler, o contador do celular continua e só as calorias saem', () => {
  assert.deepEqual(phoneOnly({ steps: 'phone', calories: true, consentId: 'a1' }), { steps: 'phone', calories: false, consentId: 'a1' });
});

test('quem só usa o contador do celular não muda nada', () => {
  const link = { steps: 'phone', calories: false, consentId: 'a1' } as const;
  assert.equal(phoneOnly(link), link);
});
