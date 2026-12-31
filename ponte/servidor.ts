// O servidor da IA do aplicativo. Só ele tem a chave da API. Hoje responde aos testes do painel; a dieta, o treino e a foto do prato entram aqui.
import { readFile } from 'node:fs/promises';
import Anthropic from '@anthropic-ai/sdk';
import { doc, getDocFromServer, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';

import { ask, failOf, findModels, keyOf, worstOf, type Ask, type Found, type Reply } from './claude.ts';
import { BEAT_MS } from './cli.ts';
import { enter, stop } from './conta.ts';
import { aiStateOf, ANSWER_MAX, JOBS, monthOf, PROMPT_MAX, settingsOf, TEST_MS, type AiState, type Job, type KeyState, type Settings } from './ia.ts';

const CHAVE = process.env.CHAVE || '/run/ponte/chave';
const CHECK_MS = 10 * 60_000;
const MAX_TOKENS = 8000;
const SYSTEM = 'Você é o Leon, o camaleão do Fitmeleon, um aplicativo brasileiro de treino e alimentação. Este é um teste feito pelos donos no painel. Responda em português do Brasil, em texto simples, com no máximo três parágrafos curtos. Não invente dados de pessoas nem do aplicativo.';

async function main() {
  const { db, uid } = await enter();
  const key = (await readFile(CHAVE, 'utf8').catch(() => '')).trim();
  // Uma nova tentativa, no máximo: cada uma pode ser cobrada.
  const client = key ? new Anthropic({ apiKey: key, authToken: null, timeout: 100_000, maxRetries: 1 }) : null;
  const at = (name: string) => doc(db, 'panel', name);

  let state: AiState = aiStateOf((await getDocFromServer(at('aiState'))).data(), new Date());
  let models: Found = {};
  let settings: Settings | null = null;
  let told = '';

  const save = () => setDoc(at('aiState'), { ...state, by: uid, at: serverTimestamp() });
  /** Virou o mês: o gasto recomeça. */
  const today = () => (state.month === monthOf(new Date()) ? state : (state = { ...state, month: monthOf(new Date()), spent: 0, calls: 0 }));
  function setKey(to: KeyState) {
    state = { ...today(), key: to };
    if (told !== to) console.log(to === 'ok' ? 'IA conectada' : `IA parada: ${to}`);
    told = to;
  }
  async function check() {
    if (!client) return setKey('sem-chave');
    try {
      models = await findModels(client);
      setKey('ok');
    } catch (e) {
      setKey(keyOf(e));
    }
  }

  /** O teto vale antes de gastar: o pior caso é reservado no banco e, com a resposta, vira o custo de verdade. */
  async function pay(a: Ask): Promise<Reply> {
    const worst = worstOf(a);
    if (today().spent + worst > (settings?.cap ?? 0) * 1_000_000) return { cost: 0, fail: 'teto' };
    const { month } = state;
    const add = (v: number, calls: number) => {
      if (today().month === month) state = { ...state, spent: Math.max(0, state.spent + v), calls: state.calls + calls };
    };
    add(worst, 1);
    await save();
    let reply: Reply;
    try {
      reply = await ask(client!, a);
    } catch (e) {
      const fail = failOf(e);
      console.error('Pedido sem resposta:', fail, e instanceof Anthropic.APIError ? `${e.status ?? ''} ${e.type ?? ''} ${e.requestID ?? ''}` : '');
      if (fail === 'recusada') setKey('recusada');
      // Quem desistiu de esperar não sabe se foi cobrado: conta o pior caso.
      reply = { cost: e instanceof Anthropic.APIConnectionTimeoutError ? worst : 0, fail };
    }
    add(reply.cost - worst, 0);
    await save();
    return reply;
  }

  async function answer(t: Record<string, unknown>) {
    const job = (typeof t.job === 'string' && Object.hasOwn(JOBS, t.job) ? t.job : 'photo') as Job;
    const { model: family, effort } = settings![job];
    const model = models[family];
    const from = Date.now();
    const reply: Reply = state.key === 'sem-chave' || state.key === 'recusada' ? { cost: 0, fail: state.key } : !model ? { cost: 0, fail: state.key === 'ok' ? 'modelo' : 'fora-do-ar' }
      : await pay({ model: { id: model.id, family }, effort, system: SYSTEM, prompt: String(t.prompt).slice(0, PROMPT_MAX), maxTokens: MAX_TOKENS });
    await setDoc(at('aiAnswer'), {
      id: t.id, by: uid, at: serverTimestamp(), model: model?.name ?? '', cost: reply.cost, ms: Date.now() - from,
      ...('text' in reply ? { text: reply.text.slice(0, ANSWER_MAX), fail: '' } : { text: '', fail: reply.fail }),
    });
  }

  await check();
  // Um de cada vez: o gasto de um pedido já conta para o seguinte.
  let line = Promise.resolve();
  let last = (await getDocFromServer(at('aiAnswer'))).data()?.id as unknown;
  onSnapshot(at('ai'), { includeMetadataChanges: true }, (saved) => {
    if (saved.metadata.fromCache) return;
    const first = settings === null;
    settings = settingsOf(saved.data());
    if (first) listen();
  }, (e) => void stop(e));
  function listen() {
    onSnapshot(at('aiTest'), { includeMetadataChanges: true }, (asked) => {
      const t = asked.data();
      if (asked.metadata.fromCache || !t || t.id === last) return;
      last = t.id;
      if (Date.now() - (t.at?.toMillis?.() ?? 0) > TEST_MS) return;
      line = line.then(() => answer(t)).catch(stop);
    }, (e) => void stop(e));
  }
  await save();
  setInterval(() => void (today(), save()).catch(stop), BEAT_MS);
  setInterval(() => void check(), CHECK_MS);
}

process.on('SIGTERM', () => process.exit(0));
main().catch(stop);
