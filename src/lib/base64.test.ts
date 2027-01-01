import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { bytesOf } from './base64.ts';

test('os bytes voltam iguais, de qualquer tamanho', () => {
  for (const n of [0, 1, 2, 3, 4, 5, 256, 1000]) {
    const bytes = Uint8Array.from({ length: n }, (_, i) => (i * 7) % 256);
    assert.deepEqual(bytesOf(Buffer.from(bytes).toString('base64')), bytes);
  }
  assert.deepEqual([...bytesOf('data:image/jpeg;base64,/9j/')], [255, 216, 255]);
  assert.throws(() => bytesOf('não'));
});

test('uma foto inteira cabe', () => {
  const photo = new Uint8Array(700_000).map((_, i) => (i * 31) % 256);
  assert.ok(Buffer.from(bytesOf(Buffer.from(photo).toString('base64'))).equals(photo));
});

test('ninguém volta a usar a conversão que só quebra no celular', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !f.includes('base64'));
  assert.deepEqual(files.filter((f) => readFileSync(join('src', f), 'utf8').includes('fromBase64String')), []);
});

test('arquivo dentro de documento só vai pelo banco sem cópia no celular', () => {
  // Com a cópia, o próprio Firestore refaz o arquivo para medir o tamanho dela, e o aplicativo fecha no celular.
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f));
  const wrong = files.filter((f) => /import\s*(?:type\s*)?\{[^}]*\bBytes\b[^}]*\}\s*from 'firebase\/firestore'/.test(readFileSync(join('src', f), 'utf8')));
  assert.deepEqual(wrong, []);
  assert.match(readFileSync('src/nutrition/ask.ts', 'utf8'), /setDoc\(liteDoc\(lite, /);
});
