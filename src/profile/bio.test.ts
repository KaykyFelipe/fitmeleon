/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { MAX_BIO, MAX_BIO_LINES, tidyBio, typeBio } from './bio.ts';

test('cada Enter abre uma linha, até o limite', () => {
  assert.equal(typeBio('Corrida\nMusculação\n'), 'Corrida\nMusculação\n');
  const full = Array.from({ length: MAX_BIO_LINES }, (_, i) => `linha ${i}`).join('\n');
  assert.equal(typeBio(full), full);
  assert.equal(typeBio(`${full}\n`), `${full} `);
  assert.equal(typeBio(`${full}\na\nb`), `${full} a b`);
});

test('texto colado não passa do tamanho', () => {
  assert.equal(typeBio('a'.repeat(900)).length, MAX_BIO);
  assert.ok(typeBio('a\r\n'.repeat(200)).split('\n').length <= MAX_BIO_LINES);
});

test('ao salvar, saem os espaços e as linhas vazias que sobram', () => {
  assert.equal(tidyBio('  Corrida  \n\n\n\nMusculação \n\n'), 'Corrida\n\nMusculação');
  assert.equal(tidyBio(' \n \n'), '');
});

test('o tamanho é o mesmo das regras do Firestore', () => {
  const rules = readFileSync(new URL('../../firebase/firestore.rules', import.meta.url), 'utf8');
  assert.ok(rules.includes(`bio.size() <= ${MAX_BIO}`));
});
