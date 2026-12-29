/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { cleanUsername, MAX_USERNAME, usernameIdeas, usernameProblem } from './username.ts';

test('o que a pessoa digita vira um @ possível', () => {
  assert.equal(cleanUsername('@Ana Conceição'), 'anaconceicao');
  assert.equal(cleanUsername('João_P.Silva!'), 'joao_p.silva');
  assert.equal(cleanUsername('a'.repeat(40)).length, MAX_USERNAME);
});

test('formato do @', () => {
  for (const ok of ['ana', 'ana.souza', 'ana_', '7ana', 'joao_p.silva']) assert.equal(usernameProblem(ok), null, ok);
  for (const bad of ['', 'an', '.ana', '_ana', 'ana.', 'ana..souza', 'Ana', 'ana souza', 'aná', 'a'.repeat(21), 'suporte', 'fitmeleon.oficial']) assert.notEqual(usernameProblem(bad), null, bad);
});

test('sugestões saem do nome, sem repetir e sempre válidas', () => {
  assert.deepEqual(usernameIdeas('Ana Clara Conceição').slice(0, 3), ['anaconceicao', 'ana.conceicao', 'ana_conceicao']);
  assert.deepEqual(usernameIdeas('  '), []);
  for (const name of ['Zé', 'Li Wu', 'Maximiliano Albuquerque Vasconcelos', "Ana D'Ávila", 'Admin Fitmeleon']) for (const idea of usernameIdeas(name)) assert.equal(usernameProblem(idea), null, idea);
});

test('os nomes reservados do app são os mesmos das regras do Firestore', () => {
  const rules = readFileSync(new URL('../../firebase/firestore.rules', import.meta.url), 'utf8');
  const list = /!\(name in \[([^\]]+)\]\)/.exec(rules)![1]!;
  for (const [, name] of list.matchAll(/'([^']+)'/g)) assert.match(usernameProblem(name!) ?? '', /reservado/, name);
  assert.equal([...list.matchAll(/'[^']+'/g)].length, 9);
});
