// Um pedido à Claude pela API, com o custo e o motivo da falha. Não sabe nada do Firebase nem das pessoas do app.
import Anthropic from '@anthropic-ai/sdk';

import { MODELS, PRICE, type Effort, type Fail, type KeyState, type Model } from './ia.ts';

export type Found = Partial<Record<Model, { id: string; name: string }>>;
export type Ask = { model: { id: string; family: Model }; effort: Effort; system: string; prompt: string; maxTokens: number; /** JPEG em base64. */ image?: string; /** O formato em que a resposta tem de vir. */ schema?: Record<string, unknown> };
export type Reply = { cost: number } & ({ text: string } | { fail: Fail });

/** O modelo mais novo de cada família que a conta alcança. A pergunta não gasta crédito e também serve para conferir a chave. */
export async function findModels(client: Anthropic): Promise<Found> {
  const best: Partial<Record<Model, { id: string; name: string; at: number }>> = {};
  for await (const m of client.models.list({ limit: 100 })) {
    const family = (Object.keys(MODELS) as Model[]).find((f) => m.id.split('-').includes(f));
    const at = Date.parse(m.created_at);
    if (family && at > (best[family]?.at ?? -Infinity)) best[family] = { id: m.id, name: m.display_name, at };
  }
  return Object.fromEntries(Object.entries(best).map(([f, { id, name }]) => [f, { id, name }]));
}

/** Em milionésimos de dólar, para cima. Dólar por milhão de tokens é o mesmo que milionésimo por token. */
export function costOf(family: Model, u: { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null }) {
  const { read, write } = PRICE[family];
  return Math.ceil((u.input_tokens + (u.cache_creation_input_tokens ?? 0) * 2 + (u.cache_read_input_tokens ?? 0) * 0.1) * read + u.output_tokens * write);
}
/** O máximo de tokens que uma imagem ocupa, nos modelos que a leem em alta resolução. */
const IMAGE_TOKENS = 4784;
/** O máximo que um pedido pode custar. Um token tem pelo menos um byte; a sobra é do que a API põe em volta. */
export const worstOf = (a: Ask) => costOf(a.model.family, { input_tokens: Buffer.byteLength(a.system + a.prompt + (a.schema ? JSON.stringify(a.schema) : '')) + 1000 + (a.image ? IMAGE_TOKENS : 0), output_tokens: a.maxTokens });

/** Quem desiste no meio não fica sabendo quanto a IA escreveu. Conta pelo tempo, acima do que os modelos escrevem por segundo. */
const PACE = 200;
export const brokenCost = (a: Ask, ms: number) => worstOf({ ...a, maxTokens: Math.min(a.maxTokens, Math.ceil((ms / 1000) * PACE)) });

export function failOf(e: unknown): Fail {
  // Desistência ou prazo nosso.
  if (e instanceof Anthropic.APIUserAbortError) return 'fora-do-ar';
  if (e instanceof Anthropic.APIConnectionError) return 'fora-do-ar';
  if (!(e instanceof Anthropic.APIError)) return 'erro';
  if (e.type === 'billing_error' || e.status === 402) return 'sem-credito';
  if (e.status === 401 || e.status === 403) return 'recusada';
  if (e.status === 404) return 'modelo';
  if (e.status === 429) return JSON.stringify(e.error ?? '').includes('enforced_spend_limit_reached') ? 'sem-credito' : 'cheia';
  return (e.status ?? 0) >= 500 ? 'fora-do-ar' : 'erro';
}
export const keyOf = (e: unknown): KeyState => (failOf(e) === 'recusada' ? 'recusada' : 'sem-rede');

/** `signal` interrompe o pedido. `onText` recebe o que já foi escrito, enquanto a IA escreve. */
export type Live = { signal?: AbortSignal; onText?: (soFar: string) => void };
export async function ask(client: Anthropic, a: Ask, { signal, onText }: Live = {}): Promise<Reply> {
  const body: Anthropic.MessageCreateParamsNonStreaming = {
    model: a.model.id, max_tokens: a.maxTokens, system: a.system,
    output_config: { effort: a.effort, ...(a.schema && { format: { type: 'json_schema' as const, schema: a.schema } }) },
    messages: [{ role: 'user', content: a.image ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: a.image } }, { type: 'text', text: a.prompt }] : a.prompt }],
  };
  // Aos poucos, a conexão não cai em uma resposta demorada, e dá para mostrar cada refeição que fica pronta.
  const r = onText ? await client.messages.stream(body, { signal }).on('text', (_, soFar) => onText(soFar)).finalMessage() : await client.messages.create(body, { signal });
  const cost = costOf(a.model.family, r.usage);
  if (r.stop_reason === 'refusal') return { cost, fail: 'negada' };
  if (r.stop_reason === 'schema_enforcement_failed') return { cost, fail: 'erro' };
  if (r.stop_reason === 'max_tokens') return { cost, fail: 'cortada' };
  const text = r.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('').trim();
  return text ? { cost, text } : { cost, fail: 'erro' };
}
