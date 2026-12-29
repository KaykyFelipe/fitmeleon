import assert from 'node:assert/strict';
import { test } from 'node:test';

import { drawerAt, staysOpen } from './drawer.ts';

test('o menu segue o dedo e não passa do lugar', () => {
  assert.equal(drawerAt(0, 161, 322), 0.5);
  assert.equal(drawerAt(0, -80, 322), 0);
  assert.ok(drawerAt(1, 100, 322) < 1.05);
});

test('soltar no meio decide pela metade, e o peteleco decide sozinho', () => {
  assert.equal(staysOpen(0.6, 0), true);
  assert.equal(staysOpen(0.4, 0), false);
  assert.equal(staysOpen(0.1, 900), true);
  assert.equal(staysOpen(0.9, -900), false);
});
