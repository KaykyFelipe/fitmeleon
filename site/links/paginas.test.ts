/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { campos, encher, fotoDoPerfil, pedido, perfil, post } from './paginas.ts';

const FOTO = 'https://firebasestorage.googleapis.com/v0/b/x/o/foto.jpg?alt=media&token=1';
const cartao = { uid: 'u1', private: false, name: 'Ana <b>', bio: 'Corro\nsempre', photoUrl: FOTO, activities: 1284, followers: 1, following: 0 };

test('só endereços de perfil e de post chegam ao banco', () => {
  assert.deepEqual(pedido('/@Ana.Treina'), { tipo: 'perfil', id: 'ana.treina', foto: false });
  assert.deepEqual(pedido('/%40ana/foto'), { tipo: 'perfil', id: 'ana', foto: true });
  assert.deepEqual(pedido('/p/aB_1-9/'), { tipo: 'post', id: 'aB_1-9', foto: false });
  for (const outro of ['/', '/@a', '/@ana..x', '/@ana/../b', '/p/', '/p/a/b', '/p/a%2Fb', '/%', '/@ana%00b']) assert.equal(pedido(outro), null, outro);
});

test('o perfil mostra nome, bio e números, sem deixar passar código', () => {
  const p = perfil('ana', cartao);
  assert.match(p.corpo, /Ana &#60;b&#62;/);
  assert.match(p.corpo, /<dt>atividades<\/dt><dd>1\.284<\/dd>/);
  assert.match(p.corpo, /<dt>seguidor<\/dt><dd>1<\/dd>/);
  assert.equal(p.app, 'fitmeleon://u/ana');
  assert.equal(p.imagem, '/@ana/foto');
  assert.ok(!p.corpo.includes('firebasestorage') && !p.corpo.includes('u1'));
  assert.equal(encher('<title>%%titulo%%</title>', p), '<title>Ana &#60;b&#62; (@ana) | Fitmeleon</title>');
});

test('conta privada mostra o mesmo cabeçalho do app e avisa que os posts são fechados', () => {
  const p = perfil('ana', { ...cartao, private: true });
  assert.ok(p.corpo.includes('Ana') && p.corpo.includes('Corro') && p.corpo.includes('1.284'));
  assert.match(p.corpo, /Perfil privado/);
  assert.ok(!perfil('ana', cartao).corpo.includes('Perfil privado'));
  assert.equal(fotoDoPerfil({ ...cartao, private: true }), FOTO);
  assert.ok(!/privado/.test(perfil('ana', null).corpo));
});

test('foto de fora do app não é buscada', () => {
  for (const photoUrl of ['http://169.254.169.254/', 'https://firebasestorage.googleapis.com.outro.com/x', null, 7]) assert.equal(fotoDoPerfil({ ...cartao, photoUrl }), null);
});

test('o post mostra o treino, e um post fechado ou quebrado não derruba a página', () => {
  const doc = campos({
    visibility: { stringValue: 'public' }, type: { stringValue: 'run' }, text: { stringValue: 'Que manhã' }, author: { mapValue: { fields: { name: { stringValue: 'Caio' } } } }, media: { arrayValue: {} },
    attachment: { mapValue: { fields: { modality: { stringValue: 'run' }, title: { stringValue: 'No parque' }, durationS: { integerValue: '1500' }, distanceM: { doubleValue: 5000 }, kind: { nullValue: null } } } },
  });
  const p = post('abc', doc);
  assert.equal(p.titulo, 'Caio no Fitmeleon: Corrida');
  assert.match(p.corpo, /No parque/);
  assert.match(p.corpo, /<dt>distância<\/dt><dd>5 km<\/dd>/);
  assert.match(post('abc', { ...doc, visibility: 'followers' }).corpo, /camuflagem/);
  assert.match(post('abc', { visibility: 'public', type: 'constructor', attachment: { modality: 'gym' }, text: 'oi' }).corpo, /oi/);
});
