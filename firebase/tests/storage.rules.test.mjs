// Regras do Storage. Roda com `npm run test:rules`, no emulador.
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteObject, getBytes, listAll, ref, uploadBytes } from 'firebase/storage';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';

let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-fitmeleon',
    storage: { rules: readFileSync('firebase/storage.rules', 'utf8'), host: '127.0.0.1', port: 9199 },
  });
});
after(() => env.cleanup());

const face = (uid) => ref((uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).storage(), 'users/ana/avatar/foto.jpg');
const small = new Uint8Array(1000);
const jpeg = { contentType: 'image/jpeg' };

test('foto do perfil: só o dono sobe, troca e apaga; quem tem conta vê', async () => {
  await assertFails(uploadBytes(face('bia'), small, jpeg));
  await assertFails(uploadBytes(face(null), small, jpeg));
  await assertSucceeds(uploadBytes(face('ana'), small, jpeg));
  await assertSucceeds(uploadBytes(face('ana'), small, jpeg));
  await assertSucceeds(getBytes(face('bia')));
  await assertFails(getBytes(face(null)));
  await assertFails(deleteObject(face('bia')));
  await assertSucceeds(deleteObject(face('ana')));
});

test('foto do perfil: só imagem de até 5 MB', async () => {
  await assertFails(uploadBytes(face('ana'), small, { contentType: 'text/html' }));
  await assertFails(uploadBytes(face('ana'), new Uint8Array(6 * 1024 * 1024), jpeg));
});

test('só o dono lista os próprios arquivos', async () => {
  const folder = (uid) => ref(env.authenticatedContext(uid).storage(), 'users/ana/posts');
  await assertSucceeds(listAll(folder('ana')));
  await assertFails(listAll(folder('bia')));
});
