// O servidor da IA do aplicativo. Só ele tem a chave da API. Responde aos testes do painel, às fotos do prato e aos pedidos de dieta; o treino entra aqui.
// Todo pedido passa por guarda.ts, que prende a IA nos assuntos do Fitmeleon.
import { readFile } from 'node:fs/promises';
import Anthropic from '@anthropic-ai/sdk';
import { Bytes, collection, deleteDoc, doc, getDocFromServer, onSnapshot, serverTimestamp, setDoc, type DocumentData } from 'firebase/firestore';

import { ask, brokenCost, failOf, findModels, keyOf, worstOf, type Ask, type Found, type Live, type Reply } from './claude.ts';
import { BEAT_MS } from './cli.ts';
import { enter, stop } from './conta.ts';
import { askText, DIET_MS, DIET_SCHEMA, DIET_SYSTEM, DIET_TOKENS, dietOf, orderOf, partsOf, RETRY_MS, WORK_MS, type Checked } from './dieta.ts';
import { aiStateOf, ANSWER_MAX, CHANGES_EACH, JOBS, monthOf, MOST, PROMPT_MAX, settingsOf, TEST_MS, type AiState, type Fail, type Job, type KeyState, type Settings } from './ia.ts';
import { plainText, TALK_SCHEMA, TALK_SYSTEM, talkOf } from './guarda.ts';
import { isJpeg, PLATE_MS, plateOf, PROMPT, SCHEMA, SYSTEM as PLATE_SYSTEM } from './prato.ts';

const CHAVE = process.env.CHAVE || '/run/ponte/chave';
const CHECK_MS = 10 * 60_000;
const MAX_TOKENS = 8000;
/** Quantas fotos são analisadas ao mesmo tempo, e quantas dietas. */
const AT_ONCE = 4;
/** Pedidos sem resultado que uma pessoa pode fazer em um dia. */
const MOST_MISSES = 20;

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
  async function pay(a: Ask, live: Live = {}): Promise<Reply> {
    const worst = worstOf(a);
    const from = Date.now();
    if (today().spent + worst > (settings?.cap ?? 0) * 1_000_000) return { cost: 0, fail: 'teto' };
    const { month } = state;
    const add = (v: number, calls: number) => {
      if (today().month === month) state = { ...state, spent: Math.max(0, state.spent + v), calls: state.calls + calls };
    };
    add(worst, 1);
    await save();
    let reply: Reply;
    try {
      reply = await ask(client!, a, live);
    } catch (e) {
      const fail = failOf(e);
      console.error('Pedido sem resposta:', fail, e instanceof Anthropic.APIError ? `${e.status ?? ''} ${e.type ?? ''} ${e.requestID ?? ''}` : '');
      if (fail === 'recusada') setKey('recusada');
      // Quem desistiu de esperar não sabe se foi cobrado: conta o pior caso.
      reply = { cost: e instanceof Anthropic.APIUserAbortError ? Math.min(worst, brokenCost(a, Date.now() - from)) : e instanceof Anthropic.APIConnectionTimeoutError ? worst : 0, fail };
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
    const fail = down(family);
    // O teste usa as mesmas travas que a conversa vai ter: serve para os donos tentarem tirar a IA do assunto.
    const said: Reply = fail || !model ? { cost: 0, fail: fail ?? 'modelo' }
      : await pay({ model: { id: model.id, family }, effort, system: TALK_SYSTEM, prompt: plainText(t.prompt, PROMPT_MAX) || 'Oi', maxTokens: MAX_TOKENS, schema: TALK_SCHEMA });
    const talk = 'text' in said ? talkOf(said.text, ANSWER_MAX) : null;
    const reply: Reply = talk ? { cost: said.cost, text: talk.text } : { cost: said.cost, fail: 'fail' in said ? said.fail : 'erro' };
    await setDoc(at('aiAnswer'), {
      id: t.id, by: uid, at: serverTimestamp(), model: model?.name ?? '', cost: reply.cost, ms: Date.now() - from,
      ...('text' in reply ? { text: reply.text, fail: '' } : { text: '', fail: reply.fail }),
    });
  }

  /** `null` com a IA de pé; senão, por que ela não responde. */
  const down = (family: Settings['photo']['model']): Fail | null => (state.key === 'sem-chave' || state.key === 'recusada' ? state.key : models[family] ? null : state.key === 'ok' ? 'modelo' : 'fora-do-ar');

  /** Pedidos que não deram em nada, por pessoa, no dia. Elas não contam no mês, mas custam: depois de muitas, só amanhã. */
  let misses = { day: '', of: new Map<string, number>() };
  const missesOf = (who: string) => {
    const day = new Date().toISOString().slice(0, 10);
    if (misses.day !== day) misses = { day, of: new Map() };
    return misses.of.get(who) ?? 0;
  };
  const miss = (who: string) => misses.of.set(who, missesOf(who) + 1);

  /**
   * Uma foto do prato. As regras do banco já conferiram o plano e a autorização; aqui entram o limite do mês e a foto em si. Só conta a foto
   * que voltou com comida: erro, foto sem comida e desistência não gastam. `waiting` diz se a pessoa ainda espera por esta.
   */
  async function plate(who: string, asked: DocumentData, waiting: () => boolean, signal: AbortSignal) {
    const reply = (more: object) => setDoc(doc(db, 'plateAnswers', who), { id: asked.id, foods: [], doubts: [], note: '', sure: '', fail: '', ...more, at: serverTimestamp() });
    const { model: family, effort } = settings!.photo;
    const limit = asked.plan === 'owner' ? MOST.photos : asked.plan === 'pro' ? settings!.photosPro : settings!.photosPlus;
    const month = monthOf(new Date());
    const saved = (await getDocFromServer(doc(db, 'plateUse', who))).data();
    const used = saved?.month === month && Number.isInteger(saved.used) ? (saved.used as number) : 0;
    const count = (n: number) => setDoc(doc(db, 'plateUse', who), { month, used: n, limit, at: serverTimestamp() });
    const image = asked.image instanceof Bytes ? asked.image.toUint8Array() : new Uint8Array();
    if (!isJpeg(image)) return reply({ fail: 'foto' });
    if (used >= limit) return Promise.all([count(used), reply({ fail: 'limite' })]);
    const fail = down(family);
    if (fail) return reply({ fail });
    if (missesOf(who) >= MOST_MISSES) return reply({ fail: 'cheia' });
    const said = await pay({ model: { id: models[family]!.id, family }, effort, system: PLATE_SYSTEM, prompt: PROMPT, maxTokens: MAX_TOKENS, image: Buffer.from(image).toString('base64'), schema: SCHEMA }, { signal });
    if (signal.aborted) return void miss(who);
    const seen = 'text' in said ? plateOf(said.text) : null;
    if (!seen) return reply({ fail: 'fail' in said ? said.fail : 'erro' });
    // Quem desistiu não recebe a resposta, e por isso também não gasta a foto.
    if (!waiting()) return void miss(who);
    if (!seen.foods.length) {
      miss(who);
      return reply({ fail: 'sem-comida' });
    }
    await count(used + 1);
    return reply(seen);
  }

  /**
   * Uma dieta nova ou uma mudança na que ela tem. As regras do banco já conferiram o plano e a autorização. A resposta passa por dieta.ts: se
   * não servir, a IA tenta mais uma vez sabendo o que errou. Só conta no mês o que chegou à pessoa. Cada refeição pronta já vai para a tela.
   */
  async function diet(who: string, asked: DocumentData, waiting: () => boolean, signal: AbortSignal) {
    const from = Date.now();
    const reply = (more: { answer?: string; fail?: string }) => {
      console.log(`Dieta: ${more.fail ? `sem resposta (${more.fail})` : 'pronta'} em ${Math.round((Date.now() - from) / 1000)} s`);
      return answerDiet(who, asked, more);
    };
    const order = orderOf(asked.order);
    if (!order) return reply({ fail: 'erro' });
    const { model: family, effort } = settings!.diet;
    const limit = asked.plan === 'owner' ? MOST.diets : settings!.diets;
    const month = monthOf(new Date());
    const saved = (await getDocFromServer(doc(db, 'dietUse', who))).data();
    const had = (v: unknown) => (saved?.month === month && Number.isInteger(v) ? (v as number) : 0);
    const [made, changed] = [had(saved?.used), had(saved?.changed)];
    const count = (more: object) => setDoc(doc(db, 'dietUse', who), { month, used: made, changed, limit, ...more, at: serverTimestamp() });
    if (order.mode === 'montar' ? made >= limit : changed >= limit * CHANGES_EACH) return Promise.all([count({}), reply({ fail: 'limite' })]);
    const fail = down(family);
    if (fail) return reply({ fail });
    if (missesOf(who) >= MOST_MISSES) return reply({ fail: 'cheia' });
    const model = { id: models[family]!.id, family };
    let best: (Checked & { about: 'dieta' }) | null = null;
    let wrong: string[] = [];
    let why = 'erro';
    const due = AbortSignal.any([signal, AbortSignal.timeout(WORK_MS)]);
    let shown = 0;
    const onText = (soFar: string) => {
      const parts = partsOf(soFar, order);
      if (parts.length <= shown || !waiting()) return;
      shown = parts.length;
      void answerDiet(who, asked, { answer: JSON.stringify({ parts }) }).catch(() => {});
    };
    for (let turn = 0; turn < 2; turn++) {
      const said = await pay({ model, effort, system: DIET_SYSTEM, prompt: askText(order, wrong), maxTokens: DIET_TOKENS, schema: DIET_SCHEMA }, { signal: due, ...(order.live && { onText }) });
      const seen = 'text' in said ? dietOf(said.text, order) : null;
      if (!waiting()) return void miss(who);
      if (seen && seen.about !== 'dieta') {
        miss(who);
        return reply({ fail: seen.about });
      }
      if (seen?.about === 'dieta') {
        if (seen.usable) best = seen;
        ({ wrong } = seen);
        if (!seen.again) break;
      } else if ('fail' in said) {
        why = said.fail;
        break;
      }
      if (Date.now() - from > (best && !best.same ? RETRY_MS.nearly : RETRY_MS.broken)) break;
    }
    if (!best) {
      miss(who);
      return reply({ fail: why });
    }
    await count(order.mode === 'montar' ? { used: made + 1 } : { changed: changed + 1 });
    return reply({ answer: JSON.stringify(best.diet) });
  }

  const answerDiet = (who: string, asked: DocumentData, more: object) => setDoc(doc(db, 'dietAnswers', who), { id: asked.id, answer: '', fail: '', ...more, at: serverTimestamp() });
  /** Assim que o pedido chega, mesmo que ele vá esperar a vez: sem isso, o app não sabe se há alguém do outro lado. */
  const received = (who: string, asked: DocumentData) => {
    if (orderOf(asked.order)?.live) answerDiet(who, asked, {}).catch(() => {});
  };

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
    queue('plates', PLATE_MS, plate);
    queue('dietAsks', DIET_MS, diet, received);
  }
  /**
   * Os pedidos de uma coleção, um documento por pessoa. Correm em paralelo, em poucas filas. Os de uma pessoa vão sempre na mesma, um depois
   * do outro: é o que faz o limite do mês valer. Quem desiste ou pede de novo interrompe o anterior, para não esperar por ele. O teto de gasto vale para todos: `pay` reserva antes de perguntar.
   */
  function queue(name: string, most: number, work: (who: string, asked: DocumentData, waiting: () => boolean, signal: AbortSignal) => Promise<unknown>, got?: (who: string, asked: DocumentData) => void) {
    const lines = Array.from({ length: AT_ONCE }, () => Promise.resolve());
    const seen = new Map<string, string>();
    const running = new Map<string, AbortController>();
    onSnapshot(collection(db, name), { includeMetadataChanges: true }, (all) => {
      if (all.metadata.fromCache) return;
      for (const { type, doc: found } of all.docChanges()) {
        const asked = found.data();
        if (type === 'removed') {
          seen.delete(found.id);
          running.get(found.id)?.abort();
          continue;
        }
        if (!asked.at || seen.get(found.id) === asked.id) continue;
        seen.set(found.id, String(asked.id));
        running.get(found.id)?.abort();
        if (Date.now() - asked.at.toMillis() < most) got?.(found.id, asked);
        const slot = [...found.id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 0) % AT_ONCE;
        // A pessoa pode ter pedido outra coisa enquanto este esperava.
        const waiting = () => seen.get(found.id) === asked.id;
        lines[slot] = lines[slot]!.then(async () => {
          if (!waiting()) return;
          const stopper = new AbortController();
          running.set(found.id, stopper);
          try {
            if (Date.now() - asked.at.toMillis() < most) await work(found.id, asked, waiting, stopper.signal);
          } finally {
            if (running.get(found.id) === stopper) running.delete(found.id);
          }
          // O pedido não fica: respondido ou velho demais, ele sai.
          if (waiting()) await deleteDoc(found.ref);
        }).catch((e) => console.error('Pedido sem resposta:', name, String((e as { code?: unknown })?.code ?? e)));
      }
    }, (e) => void stop(e));
  }
  await save();
  setInterval(() => void (today(), save()).catch(stop), BEAT_MS);
  setInterval(() => void check(), CHECK_MS);
}

process.on('SIGTERM', () => process.exit(0));
main().catch(stop);
