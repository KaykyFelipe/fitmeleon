import assert from 'node:assert/strict';
import { test } from 'node:test';

import { authMessage, codeOf, isCancelled, looksLikeEmail, passwordProblem, resendWait, RESEND_MS } from './account.ts';

test('e-mail: aceita um endereço comum, com espaços em volta', () => {
  assert.equal(looksLikeEmail(' pessoa@exemplo.com.br '), true);
});

test('e-mail: recusa sem arroba, sem domínio ou com espaço no meio', () => {
  for (const text of ['', 'pessoa', 'pessoa@', 'pessoa@exemplo', '@exemplo.com', 'pes soa@exemplo.com']) {
    assert.equal(looksLikeEmail(text), false, text);
  }
});

test('trocar senha: tudo certo não tem problema', () => {
  assert.equal(passwordProblem({ current: 'antiga1', next: 'nova123', again: 'nova123' }), null);
});

test('trocar senha: a nova precisa de 6 caracteres', () => {
  assert.match(passwordProblem({ current: 'antiga1', next: 'nova1', again: 'nova1' }) ?? '', /6 caracteres/);
});

test('trocar senha: as duas novas precisam ser iguais', () => {
  assert.match(passwordProblem({ current: 'antiga1', next: 'nova123', again: 'nova124' }) ?? '', /iguais/);
});

test('trocar senha: a nova não pode ser a atual', () => {
  assert.match(passwordProblem({ current: 'antiga1', next: 'antiga1', again: 'antiga1' }) ?? '', /diferente/);
});

test('mensagem: credencial errada fala de e-mail e senha ao entrar, e da senha atual ao trocar', () => {
  assert.match(authMessage('auth/invalid-credential', 'entrar'), /E-mail ou senha/);
  assert.match(authMessage('auth/invalid-credential', 'trocar'), /senha atual/);
  assert.match(authMessage('auth/wrong-password', 'trocar'), /senha atual/);
});

test('mensagem: um erro que o app não conhece ainda diz o que fazer', () => {
  assert.equal(authMessage('auth/algo-novo', 'entrar'), 'Não deu certo. Tente de novo.');
  assert.equal(authMessage(undefined, 'trocar'), 'Não deu certo. Tente de novo.');
});

test('mensagem: com o botão do Google na tela, a senha errada lembra dele', () => {
  assert.match(authMessage('auth/invalid-credential', 'entrar', 'o Google'), /já entrou com o Google/);
  assert.match(authMessage('auth/invalid-credential', 'entrar', 'o Google ou a Apple'), /já entrou com o Google ou a Apple/);
  assert.doesNotMatch(authMessage('auth/invalid-credential', 'trocar', 'o Google'), /Google/);
});

test('mensagem: Google sem conta no celular diz o que fazer', () => {
  assert.match(authMessage('google/sem-conta', 'entrar'), /conta Google/);
});

test('código do erro: acha em qualquer erro e não inventa', () => {
  assert.equal(codeOf(Object.assign(new Error('x'), { code: 'auth/invalid-email' })), 'auth/invalid-email');
  assert.equal(codeOf(new Error('x')), undefined);
  assert.equal(codeOf(null), undefined);
  assert.equal(codeOf({ code: 7 }), undefined);
});

test('desistir do login não é erro', () => {
  assert.equal(isCancelled('auth/popup-closed-by-user'), true);
  assert.equal(isCancelled('auth/network-request-failed'), false);
  assert.equal(isCancelled(undefined), false);
});

test('enviar de novo: conta os segundos que faltam e libera no fim', () => {
  const sentAt = 1_000_000;
  assert.equal(resendWait(null, sentAt), 0);
  assert.equal(resendWait(sentAt, sentAt), RESEND_MS / 1000);
  assert.equal(resendWait(sentAt, sentAt + RESEND_MS - 1), 1);
  assert.equal(resendWait(sentAt, sentAt + RESEND_MS), 0);
});

test('enviar de novo: relógio do celular atrasado não prende a pessoa por mais tempo', () => {
  assert.equal(resendWait(1_000_000, 0), RESEND_MS / 1000);
});
