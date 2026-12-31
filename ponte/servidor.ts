// O servidor da IA do aplicativo. Só ele tem a chave da API. Responde aos testes do painel e às fotos do prato; a dieta e o treino entram aqui.
// Todo pedido passa por guarda.ts, que prende a IA nos assuntos do Fitmeleon.
import { readFile } from 'node:fs/promises';
import Anthropic from '@anthropic-ai/sdk';
import { Bytes, collection, deleteDoc, doc, getDocFromServer, onSnapshot, serverTimestamp, setDoc, type DocumentData } from 'firebase/firestore';

import { ask, failOf, findModels, keyOf, worstOf, type Ask, type Found, type Reply } from './claude.ts';
import { BEAT_MS } from './cli.ts';
import { enter, stop } from './conta.ts';
import { aiStateOf, ANSWER_MAX, JOBS, monthOf, MOST, PROMPT_MAX, settingsOf, TEST_MS, type AiState, type Fail, type Job, type KeyState, type Settings } from './ia.ts';
import { plainText, TALK_SCHEMA, TALK_SYSTEM, talkOf } from './guarda.ts';
import { isJpeg, PLATE_MS, plateOf, PROMPT, SCHEMA, SYSTEM as PLATE_SYSTEM } from './prato.ts';

const CHAVE = process.env.CHAVE || '/run/ponte/chave';
const CHECK_MS = 10 * 60_000;
const MAX_TOKENS = 8000;
/** Quantas fotos são analisadas ao mesmo tempo. */
const PHOTOS_AT_ONCE = 4;
/** Fotos sem resultado que uma pessoa pode mandar em um dia. */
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

  /** Fotos que não deram em nada, por pessoa, no dia. Elas não contam no mês, mas custam: depois de muitas, só amanhã. */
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
  async function plate(who: string, asked: DocumentData, waiting: () => boolean) {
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
    const said = await pay({ model: { id: models[family]!.id, family }, effort, system: PLATE_SYSTEM, prompt: PROMPT, maxTokens: MAX_TOKENS, image: Buffer.from(image).toString('base64'), schema: SCHEMA });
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
    // As fotos correm em paralelo, em poucas filas. As de uma pessoa vão sempre na mesma, uma depois da outra: é o que faz o limite do mês valer. O teto de gasto vale para todas: `pay` reserva antes de perguntar.
    const lines = Array.from({ length: PHOTOS_AT_ONCE }, () => Promise.resolve());
    const seen = new Map<string, string>();
    onSnapshot(collection(db, 'plates'), { includeMetadataChanges: true }, (all) => {
      if (all.metadata.fromCache) return;
      for (const { type, doc: found } of all.docChanges()) {
        const asked = found.data();
        if (type === 'removed') { seen.delete(found.id); continue; }
        if (!asked.at || seen.get(found.id) === asked.id) continue;
        seen.set(found.id, String(asked.id));
        const slot = [...found.id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 0) % PHOTOS_AT_ONCE;
        lines[slot] = lines[slot]!.then(async () => {
          // A pessoa pode ter pedido outra enquanto esta esperava.
          if (seen.get(found.id) !== asked.id) return;
          if (Date.now() - asked.at.toMillis() < PLATE_MS) await plate(found.id, asked, () => seen.get(found.id) === asked.id);
          // A foto não fica: respondida ou velha demais, ela sai.
          if (seen.get(found.id) === asked.id) await deleteDoc(found.ref);
        }).catch((e) => console.error('Foto sem resposta:', String((e as { code?: unknown })?.code ?? e)));
      }
    }, (e) => void stop(e));
  }
  await save();
  setInterval(() => void (today(), save()).catch(stop), BEAT_MS);
  setInterval(() => void check(), CHECK_MS);
}

process.on('SIGTERM', () => process.exit(0));
main().catch(stop);
