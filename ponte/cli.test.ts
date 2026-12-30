import assert from 'node:assert/strict';
import { test } from 'node:test';

import { alive, choiceOf, fileOf, openPass, packPass } from './cli.ts';

test('sem escolha, ou com escolha errada, a CLI decide sozinha', () => {
  assert.equal(fileOf(choiceOf(undefined)), '{}\n');
  assert.equal(fileOf(choiceOf({ model: 'constructor', effort: 'max' })), '{}\n');
});

test('o arquivo da CLI leva só o que foi escolhido', () => {
  assert.deepEqual(JSON.parse(fileOf(choiceOf({ model: 'opus', effort: 'high' }))), { model: 'opus', effortLevel: 'high' });
  assert.deepEqual(JSON.parse(fileOf(choiceOf({ model: 'haiku' }))), { model: 'haiku' });
});

test('três minutos sem sinal são queda', () => {
  const now = new Date(2026, 11, 30, 12);
  assert.equal(alive(new Date(now.getTime() - 120_000), now), true);
  assert.equal(alive(new Date(now.getTime() - 181_000), now), false);
  assert.equal(alive(null, now), false);
});

test('o código do painel abre inteiro na VPS, e texto errado é recusado', () => {
  const pass = { apiKey: 'chave', projectId: 'projeto', email: 'ponte@exemplo.com', password: 'S-_enha' };
  assert.deepEqual(openPass(` ${packPass(pass)}\n`), pass);
  for (const bad of ['', 'qualquer coisa', 'fitmeleon-', `fitmeleon-${btoa('["a","b"]')}`]) assert.throws(() => openPass(bad));
});
