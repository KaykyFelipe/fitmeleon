import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';

import { androidFailure, codeFrom, googlePage, redirectOf, tokenRequest, urlSafe } from './google-flow.ts';

const CLIENT = '123-abc.apps.googleusercontent.com';

test('volta do Google: o endereço é o identificador ao contrário, como o Google pede no iPhone', () => {
  assert.equal(redirectOf(CLIENT), 'com.googleusercontent.apps.123-abc:/oauthredirect');
});

test('página do Google: pede só quem é a pessoa, sempre deixa escolher a conta e leva a prova', () => {
  const url = new URL(googlePage({ clientId: CLIENT, state: 'estado', challenge: 'prova' }));
  assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    client_id: CLIENT,
    redirect_uri: 'com.googleusercontent.apps.123-abc:/oauthredirect',
    response_type: 'code',
    scope: 'openid email profile',
    code_challenge: 'prova',
    code_challenge_method: 'S256',
    state: 'estado',
    prompt: 'select_account',
    hl: 'pt-BR',
  });
});

test('volta do Google: entrega o código quando o estado é o mesmo', () => {
  assert.equal(codeFrom('com.googleusercontent.apps.123-abc:/oauthredirect?state=estado&code=4%2F0Ab_c&scope=email', 'estado'), '4/0Ab_c');
});

test('volta do Google: quem toca em Cancelar não recebe erro', () => {
  assert.equal(codeFrom('com.googleusercontent.apps.123-abc:/oauthredirect?error=access_denied&state=estado', 'estado'), null);
});

test('volta do Google: estado diferente ou sem código é recusado', () => {
  assert.throws(() => codeFrom('com.googleusercontent.apps.123-abc:/oauthredirect?state=outro&code=abc', 'estado'));
  assert.throws(() => codeFrom('com.googleusercontent.apps.123-abc:/oauthredirect?state=estado', 'estado'));
  assert.throws(() => codeFrom('com.googleusercontent.apps.123-abc:/oauthredirect?error=server_error&state=estado', 'estado'));
});

test('troca do código: manda a prova e nenhum segredo', () => {
  const body = Object.fromEntries(new URLSearchParams(tokenRequest({ clientId: CLIENT, code: '4/0Ab_c', verifier: 'segredo-da-vez' })));
  assert.deepEqual(body, {
    client_id: CLIENT,
    code: '4/0Ab_c',
    code_verifier: 'segredo-da-vez',
    grant_type: 'authorization_code',
    redirect_uri: 'com.googleusercontent.apps.123-abc:/oauthredirect',
  });
});

test('prova: o base64 vira o formato de endereço', () => {
  for (const text of ['a', 'segredo', 'dBjftJeZ4CVP-mBnCO2F8LpBxG7dhQYHqKxW6xRV1kE']) {
    const digest = createHash('sha256').update(text);
    assert.equal(urlSafe(digest.copy().digest('base64')), digest.digest('base64url'));
  }
});

test('Android: fechar a janela não é erro', () => {
  assert.equal(androidFailure('ERR_GOOGLE_CANCELLED', 'activity is cancelled by the user.'), 'desistiu');
  assert.equal(androidFailure('ERR_GOOGLE_CANCELLED', '[16] Cancelled by user.'), 'desistiu');
});

test('Android: app sem cadastro no Firebase chega disfarçado de desistência, e não pode ficar mudo', () => {
  assert.equal(androidFailure('ERR_GOOGLE_CANCELLED', '[16] Account reauth failed.'), 'google/configuracao');
  assert.equal(androidFailure('ERR_GOOGLE_FAILED', '[28444] Developer console is not set up correctly.'), 'google/configuracao');
});

test('Android: celular sem conta Google e qualquer outra falha', () => {
  assert.equal(androidFailure('ERR_GOOGLE_NO_ACCOUNT', 'No credentials available'), 'google/sem-conta');
  assert.equal(androidFailure('ERR_GOOGLE_FAILED', 'algo'), 'google/falhou');
  assert.equal(androidFailure(undefined, undefined), 'google/falhou');
});
