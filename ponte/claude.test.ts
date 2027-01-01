import assert from 'node:assert/strict';
import { test } from 'node:test';
import Anthropic from '@anthropic-ai/sdk';

import { ask, brokenCost, costOf, failOf, findModels, keyOf, worstOf, type Ask } from './claude.ts';
import { aiStateOf, monthOf } from './ia.ts';

/** Uma Anthropic de mentira: nenhum teste sai para a internet nem gasta crédito. */
const fake = (status: number, body: unknown, seen: unknown[] = []) => new Anthropic({ apiKey: 'chave-de-teste', maxRetries: 0, fetch: async (_url, init) => {
  if (init?.body) seen.push(JSON.parse(String(init.body)));
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
} });
const wrong = (type: string, details?: unknown) => ({ type: 'error', error: { type, message: 'x', details } });
const said = (stop_reason: string, content: unknown[]) => ({ id: 'm', type: 'message', role: 'assistant', model: 'x', content, stop_reason, usage: { input_tokens: 100, output_tokens: 50 } });
const order: Ask = { model: { id: 'modelo-haiku-9', family: 'haiku' }, effort: 'medium', system: 'Seja breve.', prompt: 'Olá, tudo bem?', maxTokens: 8000 };

test('de cada família fica o modelo mais novo da conta', async () => {
  const m = (id: string, created_at: string) => ({ type: 'model', id, display_name: id.toUpperCase(), created_at });
  const found = await findModels(fake(200, { data: [m('x-haiku-1', '2025-01-01T00:00:00Z'), m('x-haiku-2', '2026-01-01T00:00:00Z'), m('x-opus-1', '2026-01-01T00:00:00Z'), m('x-outro-1', '2026-01-01T00:00:00Z')], has_more: false }));
  assert.deepEqual(found, { haiku: { id: 'x-haiku-2', name: 'X-HAIKU-2' }, opus: { id: 'x-opus-1', name: 'X-OPUS-1' } });
});

test('a resposta vem com o custo, e o pedido leva o esforço escolhido', async () => {
  const seen: any[] = [];
  const r = await ask(fake(200, said('end_turn', [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text: ' Oi! ' }]), seen), order);
  assert.deepEqual(r, { text: 'Oi!', cost: 35 });
  assert.deepEqual([seen[0].model, seen[0].output_config, seen[0].max_tokens], ['modelo-haiku-9', { effort: 'medium' }, 8000]);
});

test('recusa, corte e resposta vazia também custam', async () => {
  for (const [why, fail] of [['refusal', 'negada'], ['max_tokens', 'cortada'], ['end_turn', 'erro']]) assert.deepEqual(await ask(fake(200, said(why!, [])), order), { cost: 35, fail });
});

test('cada erro da Anthropic vira um motivo que o painel sabe explicar', async () => {
  const cases = [[401, 'authentication_error', 'recusada'], [403, 'permission_error', 'recusada'], [402, 'billing_error', 'sem-credito'], [404, 'not_found_error', 'modelo'], [429, 'rate_limit_error', 'cheia'], [529, 'overloaded_error', 'fora-do-ar'], [400, 'invalid_request_error', 'erro']] as const;
  for (const [status, type, fail] of cases) await assert.rejects(ask(fake(status, wrong(type)), order), (e) => failOf(e) === fail);
  await assert.rejects(ask(fake(429, wrong('rate_limit_error', { error_code: 'enforced_spend_limit_reached' })), order), (e) => failOf(e) === 'sem-credito');
  await assert.rejects(findModels(fake(401, wrong('authentication_error'))), (e) => keyOf(e) === 'recusada');
  await assert.rejects(findModels(fake(500, wrong('api_error'))), (e) => keyOf(e) === 'sem-rede');
});

test('o pior caso cobre qualquer resposta que caiba no pedido', () => {
  assert.equal(costOf('opus', { input_tokens: 1_000_000, output_tokens: 0 }), 4_000_000);
  assert.ok(worstOf(order) >= costOf('haiku', { input_tokens: 40, output_tokens: 8000 }));
});

test('o gasto recomeça a cada mês, no horário de São Paulo', () => {
  const saved = { key: 'ok', month: '2026-12', spent: 900, calls: 3 };
  assert.equal(monthOf(new Date('2027-01-01T02:00:00Z')), '2026-12');
  assert.deepEqual(aiStateOf(saved, new Date('2027-01-01T02:00:00Z')), saved);
  assert.deepEqual(aiStateOf(saved, new Date('2027-01-01T04:00:00Z')), { key: 'ok', month: '2027-01', spent: 0, calls: 0 });
  assert.deepEqual(aiStateOf({ key: 'toString', month: '2026-12', spent: -4, calls: 'x' }, new Date('2026-12-31T12:00:00Z')), { key: 'sem-chave', month: '2026-12', spent: 0, calls: 0 });
});

/** A mesma Anthropic de mentira, escrevendo aos poucos. */
const slow = (pieces: string[], wait: number) => new Anthropic({ apiKey: 'chave-de-teste', maxRetries: 0, timeout: 60, fetch: async (_url, init) => {
  const line = (type: string, more: object) => new TextEncoder().encode(`event: ${type}\ndata: ${JSON.stringify({ type, ...more })}\n\n`);
  return new Response(new ReadableStream({
    async start(c) {
      init?.signal?.addEventListener('abort', () => { try { c.error(new DOMException('x', 'AbortError')); } catch { /* já fechou */ } });
      try {
        c.enqueue(line('message_start', { message: { ...said('', []), stop_reason: null } }));
        c.enqueue(line('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }));
        for (const text of pieces) {
          await new Promise((r) => setTimeout(r, wait));
          c.enqueue(line('content_block_delta', { index: 0, delta: { type: 'text_delta', text } }));
        }
        c.enqueue(line('content_block_stop', { index: 0 }));
        c.enqueue(line('message_delta', { delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 50 } }));
        c.enqueue(line('message_stop', {}));
        c.close();
      } catch { /* interrompido */ }
    },
  }), { status: 200, headers: { 'content-type': 'text/event-stream' } });
} });

test('aos poucos, o texto chega em partes e uma resposta demorada não é cortada pelo tempo de conexão', async () => {
  const seen: string[] = [];
  const r = await ask(slow(['{"a":', '1', '}'], 50), order, { onText: (t) => seen.push(t) });
  assert.deepEqual(seen, ['{"a":', '{"a":1', '{"a":1}']);
  assert.deepEqual(r, { text: '{"a":1}', cost: 35 });
});

test('quem desiste interrompe o pedido, e o custo é contado pelo tempo', async () => {
  const from = Date.now();
  await assert.rejects(ask(slow(Array(40).fill('a'), 50), order, { onText: () => {}, signal: AbortSignal.timeout(120) }), (e) => failOf(e) === 'fora-do-ar');
  assert.ok(Date.now() - from < 1000);
  assert.ok(brokenCost(order, 5000) < brokenCost(order, 20_000));
  assert.equal(brokenCost(order, 900_000), worstOf(order));
});
