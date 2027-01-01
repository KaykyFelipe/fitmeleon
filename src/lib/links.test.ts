/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { postLink, profileLink, screenOf } from './links.ts';

test('o link compartilhado leva à tela certa, pelo site ou direto no app', () => {
  assert.equal(screenOf(profileLink('ana.treina')), '/u/ana.treina');
  assert.equal(screenOf(postLink('aB3_x-9')), '/post/aB3_x-9');
  assert.equal(screenOf('fitmeleon://u/Ana'), '/u/ana');
  assert.equal(screenOf('fitmeleon:///post/abc'), '/post/abc');
  assert.equal(screenOf('https://www.fitmeleon.com/%40ana?fbclid=1'), '/u/ana');
});

test('o que não é perfil nem post fica como veio', () => {
  for (const other of ['https://fitmeleon.com/termos/', 'https://outro.com/@ana', '/treinos', 'fitmeleon://', '/@a', '/p/a/b', 'https://fitmeleon.com.br/@ana']) assert.equal(screenOf(other), null, other);
});
