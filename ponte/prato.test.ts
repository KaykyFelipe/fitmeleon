import assert from 'node:assert/strict';
import { test } from 'node:test';
import Anthropic from '@anthropic-ai/sdk';

import { short } from '../ferramentas/alimentos/para-a-ia.mts';
import { ask, worstOf, type Ask } from './claude.ts';
import { FOODS, isJpeg, plateOf, PROMPT, SCHEMA, SYSTEM } from './prato.ts';

test('a lista do servidor é a mesma do aplicativo', () => {
  assert.deepEqual(FOODS, short(), 'rode: node ferramentas/alimentos/para-a-ia.mts');
});

test('a resposta só passa com alimentos da lista e pesos possíveis', () => {
  const said = plateOf(JSON.stringify({
    foods: [
      { food: 'arroz-branco', grams: 150, low: 120, high: 190 }, { food: 'nao-existe', grams: 100, low: 1, high: 2 }, { food: 'frango-grelhado', grams: 0, low: 0, high: 0 },
      { food: 'feijao-carioca', grams: 90, low: 200, high: 10 }, { food: 'arroz-branco', grams: 20, low: 10, high: 30 }, { food: 'batata', grams: 99999, low: 5, high: 99999 },
    ],
    doubts: [{ ask: ' Foi com\nazeite? ', food: 'azeite', grams: 8 }, { ask: '', food: 'azeite', grams: 8 }, { ask: 'Tem queijo?', food: 'inventado', grams: 8 }],
    sure: 'certeza total', note: 'molho '.repeat(150),
  }));
  assert.deepEqual(said?.foods, [
    { food: 'arroz-branco', grams: 170, low: 130, high: 220 }, { food: 'feijao-carioca', grams: 90, low: 90, high: 90 }, { food: 'batata', grams: 1500, low: 5, high: 1500 },
  ]);
  assert.deepEqual(said?.doubts, [{ ask: 'Foi com azeite?', food: 'azeite', grams: 8 }]);
  assert.equal(said?.sure, 'media');
  assert.equal(said?.note.length, 200);
  for (const bad of ['', 'oi', 'null', '[]', '{}', '{"foods":3}']) assert.equal(plateOf(bad), null);
  assert.deepEqual(plateOf('{"foods":[]}'), { foods: [], doubts: [], note: '', sure: 'media' });
});

test('só um JPEG de verdade segue', () => {
  assert.ok(isJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])));
  assert.ok(!isJpeg(new Uint8Array([0x89, 0x50, 0x4e, 0x47])));
  assert.ok(!isJpeg(new Uint8Array(0)));
});

test('o pedido leva a foto antes da pergunta, com o formato da resposta, e o pior caso cobre a imagem', async () => {
  const seen: any[] = [];
  const client = new Anthropic({ apiKey: 'chave-de-teste', maxRetries: 0, fetch: async (_u, init) => {
    seen.push(JSON.parse(String(init?.body)));
    return new Response(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'x', content: [{ type: 'text', text: '{"foods":[]}' }], stop_reason: 'end_turn', usage: { input_tokens: 12_000, output_tokens: 900 } }), { headers: { 'content-type': 'application/json' } });
  } });
  const order: Ask = { model: { id: 'modelo-haiku-9', family: 'haiku' }, effort: 'medium', system: SYSTEM, prompt: PROMPT, maxTokens: 8000, image: 'AAAA', schema: SCHEMA };
  const reply = await ask(client, order);
  assert.ok('text' in reply);
  assert.deepEqual(seen[0].messages[0].content.map((c: { type: string }) => c.type), ['image', 'text']);
  assert.equal(seen[0].output_config.format.type, 'json_schema');
  assert.ok(worstOf(order) >= reply.cost);
  assert.ok(worstOf(order) - worstOf({ ...order, image: undefined }) >= 478);
});
