import { deleteApp, initializeApp } from 'firebase/app';
import { browserPopupRedirectResolver, browserSessionPersistence, connectAuthEmulator, createUserWithEmailAndPassword, initializeAuth, inMemoryPersistence, type Auth } from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, deleteField, doc, documentId, endAt, getCountFromServer, getDoc, getDocFromServer, getDocs, getFirestore, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc,
  startAt, Timestamp, where, writeBatch, type DocumentData, type Firestore, type QueryConstraint, type WriteBatch,
} from 'firebase/firestore';

import { choiceOf, CLI_EFFORTS, CLI_MODELS, packPass, type CliChoice } from '../ponte/cli.ts';
import { badgeOf, PLANS, type Badge, type Plan } from '../src/profile/badge.ts';
import { aiStateOf, FAILS, settingsOf, type AiState, type Fail, type Job, type Settings } from '../ponte/ia.ts';
import { PROBE } from './limites.ts';
import { CYCLES, daysAgo, groupReports, startOfDay, weeks, type Cycle } from './contas.ts';

export let auth: Auth;
let db: Firestore;

/** A configuração pública vem do próprio Firebase Hosting: nada dela fica no repositório. */
export async function open() {
  const answer = await fetch('/__/firebase/init.json');
  if (!answer.ok) throw new Error('sem configuração');
  const app = initializeApp(await answer.json());
  // A sessão acaba ao fechar a aba, e nada do banco fica guardado no computador.
  auth = initializeAuth(app, { persistence: browserSessionPersistence, popupRedirectResolver: browserPopupRedirectResolver });
  auth.languageCode = 'pt-BR';
  db = getFirestore(app);
  if (location.hostname === 'localhost') {
    connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, 'localhost', 8080);
  }
}

const count = async (path: string, ...rules: QueryConstraint[]) => (await getCountFromServer(query(collection(db, path), ...rules))).data().count;
const text = (v: unknown) => (typeof v === 'string' ? v : '');
const date = (v: unknown) => (v instanceof Timestamp ? v.toDate() : null);

/** Se a conta está na lista de donos. As regras do banco conferem de novo a cada leitura. */
export async function isOwner(uid: string) {
  return (await getDoc(doc(db, 'owners', uid))).exists();
}

/** Põe o selo de dono no perfil de quem entrou e tira de quem deixou a lista. */
export async function ownerSeals(uid: string) {
  const mine = doc(db, 'users', uid);
  const me = await getDoc(mine);
  if (me.exists() && me.data().owner !== true) await writeBatch(db).update(mine, { owner: true }).commit();
  const others = await getDocs(query(collection(db, 'users'), where('owner', '==', true)));
  // As regras recusam tirar o selo de quem ainda é dono.
  await Promise.allSettled(others.docs.filter((d) => d.id !== uid).map((d) => writeBatch(db).update(d.ref, { owner: deleteField() }).commit()));
}

/** Cada número é buscado à parte: o que falhar fica nulo, e os outros aparecem. `failed` traz o motivo de cada falha. */
async function settle<T extends Record<string, unknown>>(jobs: { [K in keyof T]: Promise<T[K]> }) {
  const failed: unknown[] = [];
  const pairs = await Promise.all(
    Object.entries(jobs).map(async ([k, job]) => [k, await (job as Promise<unknown>).catch((e: unknown) => {
      failed.push(e);
      return null;
    })]),
  );
  return { ...(Object.fromEntries(pairs) as { [K in keyof T]: T[K] | null }), failed };
}

export type Downloads = { ios: number; android: number; at: Date | null };
export type Overview = Awaited<ReturnType<typeof readOverview>>;
export function readOverview(now: Date) {
  const since = (at: Date) => where('lastAt', '>=', at);
  return settle({
    profiles: count('users'),
    today: count('usage', since(startOfDay(now))),
    week: count('usage', since(daysAgo(now, 7))),
    month: count('usage', since(daysAgo(now, 30))),
    seen: count('usage'),
    ios: count('usage', where('platform', '==', 'ios')),
    android: count('usage', where('platform', '==', 'android')),
    // Na mesma ordem do feed: sem ela, o banco pediria um índice só para esta conta.
    posts: count('posts', where('visibility', '==', 'public'), where('createdAt', '>=', daysAgo(now, 7)), orderBy('createdAt', 'desc')),
    reports: count('reports', where('status', '==', 'open')),
    arrivals: Promise.all(weeks(now, 12).map(async (w) => ({ ...w, count: await count('users', where('createdAt', '>=', w.from), where('createdAt', '<', w.to)) }))),
    downloads: getDoc(doc(db, 'panel', 'downloads')).then((s): Downloads | 'none' => {
      const d = s.data();
      return d ? { ios: Number(d.ios), android: Number(d.android), at: date(d.at) } : 'none';
    }),
    newest: readPeople('recent', '', 5),
    subscribers: readSubscribers(),
  });
}

export type Subscription = { plan: Plan; cycle: Cycle; startedAt: Date | null; until: Date | null };
/** `until` nulo: sem prazo. */
export type Suspension = { until: Date | null; again: boolean; reason: string; at: Date | null };
export type Person = { id: string; name: string; username: string; photo: string | null; badge: Badge | null; since: Date | null; subscription: Subscription | null; suspension: Suspension | null; firstAt: Date | null; lastAt: Date | null; device: string };

const toSubscription = (d: DocumentData): Subscription => ({ plan: d.plan === 'pro' ? 'pro' : 'plus', cycle: d.cycle in CYCLES ? d.cycle : 'custom', startedAt: date(d.startedAt), until: date(d.until) });
export const isActive = (s: Subscription, now: Date) => !s.until || s.until > now;

/** No banco, "sem prazo" é uma data que não chega. */
const NEVER = Timestamp.fromDate(new Date(Date.UTC(9999, 0, 1)));
function toSuspension(d: DocumentData | undefined): Suspension | null {
  const until = date(d?.until);
  if (!d || !until || until <= new Date()) return null;
  return { until: until.getFullYear() > 9000 ? null : until, again: d.again === true, reason: text(d.reason), at: date(d.at) };
}

const OUR_FILES = 'https://firebasestorage.googleapis.com/';
const SYSTEMS: Record<string, string> = { ios: 'iPhone', android: 'Android', web: 'Navegador' };

async function toPerson(id: string, d: DocumentData | undefined, plan?: DocumentData): Promise<Person> {
  const read = (path: string) => getDoc(doc(db, path, id)).then((s) => s.data());
  // Sem as regras novas, ninguém está suspenso, e o resto da ficha abre.
  const [sub, use, ban] = await Promise.all([plan ?? read('subscriptions'), read('usage'), read('suspensions').catch(() => undefined)]);
  const photo = text(d?.photoUrl);
  return {
    id, name: text(d?.name) || 'Sem perfil', username: text(d?.username), photo: photo.startsWith(OUR_FILES) ? photo : null, badge: badgeOf(d, Date.now()), since: date(d?.createdAt),
    subscription: sub ? toSubscription(sub) : null, suspension: toSuspension(ban), firstAt: date(use?.firstAt), lastAt: date(use?.lastAt),
    device: use ? [SYSTEMS[text(use.platform)], text(use.version)].filter(Boolean).join(', versão ') : '',
  };
}

/** Quem tem ou já teve plano, do mais novo ao mais antigo. */
export async function readSubscribers(): Promise<Person[]> {
  const subs = (await getDocs(query(collection(db, 'subscriptions'), orderBy('startedAt', 'desc'), limit(300)))).docs;
  const names = new Map<string, DocumentData>();
  for (let i = 0; i < subs.length; i += 30) {
    const found = await getDocs(query(collection(db, 'users'), where(documentId(), 'in', subs.slice(i, i + 30).map((s) => s.id))));
    found.forEach((d) => names.set(d.id, d.data()));
  }
  return Promise.all(subs.map((s) => toPerson(s.id, names.get(s.id), s.data())));
}

/** Pelo código da conta, tenha ela perfil ou não. */
const readPerson = async (id: string) => toPerson(id, (await getDoc(doc(db, 'users', id))).data());

export type Report = { id: string; postId: string; commentId: string; authorId: string; reporterId: string; reason: string; at: Date | null; outcome: '' | 'kept' | 'suspended' };
const reports = () => collection(db, 'reports');
const toReport = (id: string, d: DocumentData): Report => ({
  id, postId: text(d.postId), commentId: text(d.commentId), authorId: text(d.authorId), reporterId: text(d.reporterId), reason: text(d.reason) || 'Sem motivo', at: date(d.createdAt),
  outcome: d.status !== 'closed' ? '' : d.outcome === 'suspended' ? 'suspended' : 'kept',
});

/** O que foi denunciado, como está agora. */
export type Content = { authorId: string; text: string; type: string; place: string; at: Date | null; followersOnly: boolean; media: { url: string; video: string }[] };
/** Uma denúncia ou várias do mesmo post. `content` nulo: a pessoa já apagou. */
export type Case = { reports: Report[]; content: Content | null; author: Person };

const TYPES: Record<string, string> = { free: 'Post', meal: 'Refeição', gym: 'Musculação', run: 'Corrida', crossfit: 'Crossfit', home: 'Treino em casa', sport: 'Esporte', progress: 'Progresso' };
const ours = (v: unknown) => (text(v).startsWith(OUR_FILES) ? text(v) : '');

async function readContent({ postId, commentId }: Report): Promise<Content | null> {
  const post = doc(db, 'posts', postId);
  const d = (await getDoc(commentId ? doc(post, 'comments', commentId) : post)).data();
  if (!d) return null;
  const media = Array.isArray(d.media) ? (d.media as DocumentData[]) : [];
  return {
    authorId: text(d.authorId), text: text(d.text), type: commentId ? 'Comentário' : (TYPES[text(d.type)] ?? 'Post'), place: text(d.place), at: date(d.createdAt), followersOnly: d.visibility === 'followers',
    media: media.map((m) => ({ url: ours(m.url), video: ours(m.video?.url) })).filter((m) => m.url),
  };
}

export async function readCases(open: boolean): Promise<Case[]> {
  // As fechadas vêm das 300 mais novas: juntar a situação com a ordem pediria um índice.
  const found = await getDocs(open ? query(reports(), where('status', '==', 'open'), limit(300)) : query(reports(), orderBy('createdAt', 'desc'), limit(300)));
  const groups = groupReports(found.docs.map((d) => toReport(d.id, d.data())).filter((r) => r.postId && (open || r.outcome)));
  const people = new Map<string, Promise<Person>>();
  const person = (id: string) => people.get(id) ?? people.set(id, readPerson(id)).get(id)!;
  return Promise.all(
    groups.slice(0, 60).map(async (list) => {
      const content = await readContent(list[0]);
      return { reports: list, content, author: await person(content?.authorId || list[0].authorId) };
    }),
  );
}

/** Quem denunciou, e o que já houve com a conta denunciada. */
export async function readCase(c: Case) {
  const [reporters, against, past] = await Promise.all([
    Promise.all([...new Set(c.reports.map((r) => r.reporterId))].slice(0, 30).map(readPerson)),
    getDocs(query(reports(), where('authorId', '==', c.author.id), limit(300))),
    getDocs(query(collection(db, 'panelLog'), where('target', '==', c.author.id), limit(50))),
  ]);
  return {
    reporters: new Map(reporters.map((p) => [p.id, p])),
    received: against.size,
    past: past.docs.map((d) => toEntry(d.data())).sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0)),
  };
}

export async function readSuspended(): Promise<Person[]> {
  const found = await getDocs(query(collection(db, 'suspensions'), where('until', '>', Timestamp.now()), limit(200)));
  const all = await Promise.all(found.docs.map((d) => readPerson(d.id).then((p) => (p.name === 'Sem perfil' ? { ...p, name: text(d.data().name) || p.name } : p))));
  return all.sort((a, b) => (b.suspension?.at?.getTime() ?? 0) - (a.suspension?.at?.getTime() ?? 0));
}

export type Group = 'recent' | 'plan' | 'owner';
/** Pelo começo do @ ou do nome. Sem busca, o grupo escolhido. */
export async function readPeople(group: Group, search: string, most = 40): Promise<Person[]> {
  const users = collection(db, 'users');
  const from = (field: string, v: string) => getDocs(query(users, orderBy(field), startAt(v), endAt(`${v}\uf8ff`), limit(20)));
  const typed = search.trim().replace(/^@/, '');
  if (!typed && group === 'plan') return (await readSubscribers()).filter((p) => p.subscription && isActive(p.subscription, new Date()));
  const found = typed
    ? await Promise.all([from('username', typed.toLowerCase()), ...new Set([typed, typed[0].toUpperCase() + typed.slice(1)])].map((v) => (typeof v === 'string' ? from('name', v) : v)))
    : [await getDocs(group === 'owner' ? query(users, where('owner', '==', true), limit(10)) : query(users, orderBy('createdAt', 'desc'), limit(most)))];
  const all = new Map(found.flatMap((f) => f.docs).map((d) => [d.id, d.data()]));
  return Promise.all([...all].map(([id, d]) => toPerson(id, d)));
}

export type Who = { uid: string; name: string };
const note = (batch: WriteBatch, by: Who, action: 'plan' | 'remove' | 'downloads' | 'suspend' | 'restore' | 'report' | 'alerts' | 'ai', target: { id: string | null; name: string } | null, detail: string) =>
  batch.set(doc(collection(db, 'panelLog')), { by: by.uid, byName: by.name.slice(0, 80), at: serverTimestamp(), action, target: target?.id ?? null, targetName: (target?.name ?? '').slice(0, 80), detail });

/** Os alertas ficam no Google, e não no banco: aqui entra só quem mexeu neles. */
export async function noteAlerts(by: Who, detail: string) {
  const batch = writeBatch(db);
  note(batch, by, 'alerts', { id: null, name: 'Alertas' }, detail);
  await batch.commit();
}

const SLOW_MS = 8000;
export type Service = { name: string; ok: boolean; ms: number };
/** Usa cada serviço de verdade, agora, daqui: o banco com as regras, a entrada na conta e os arquivos. */
export async function testServices(): Promise<Service[]> {
  const bucket = auth.app.options.storageBucket;
  const jobs: [string, () => Promise<unknown>][] = [
    ['Banco de dados', () => getDocFromServer(doc(db, PROBE))],
    ['Entrada nas contas', () => auth.currentUser!.getIdToken(true)],
  ];
  // As regras recusam, e está certo: a recusa prova que o serviço responde.
  if (bucket) jobs.push(['Fotos e vídeos', async () => {
    const { status } = await fetch(`https://firebasestorage.googleapis.com/v0/b/${bucket}/o/painel`, { cache: 'no-store' });
    if (![200, 401, 403, 404].includes(status)) throw new Error(`arquivos ${status}`);
  }]);
  return Promise.all(jobs.map(async ([name, job]) => {
    const start = performance.now();
    const ok = await Promise.race([job().then(() => true), new Promise<boolean>((done) => setTimeout(() => done(false), SLOW_MS))]).catch((e) => {
      console.error('serviço', name, e);
      return false;
    });
    return { name, ok, ms: Math.round(performance.now() - start) };
  }));
}

const br = (d: Date) => d.toLocaleDateString('pt-BR');

/** O plano, o selo no perfil e o registro entram juntos, ou nenhum entra. */
export async function setPlan(by: Who, to: Person, plan: Plan, cycle: Cycle, until: Date | null) {
  const batch = writeBatch(db);
  const end = until && Timestamp.fromDate(until);
  batch.set(doc(db, 'subscriptions', to.id), { plan, cycle, source: 'owner', startedAt: serverTimestamp(), until: end, by: by.uid, at: serverTimestamp() });
  batch.update(doc(db, 'users', to.id), { plan, planUntil: end, vip: deleteField() });
  note(batch, by, 'plan', to, `${PLANS[plan]}, ${until ? `até ${br(until)}` : 'vitalício'}`);
  await batch.commit();
}

export async function removePlan(by: Who, to: Person) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'subscriptions', to.id));
  if ((await getDoc(doc(db, 'users', to.id))).exists()) batch.update(doc(db, 'users', to.id), { plan: deleteField(), planUntil: deleteField(), vip: deleteField() });
  note(batch, by, 'remove', to, 'Plano retirado');
  await batch.commit();
}

const close = (batch: WriteBatch, by: Who, list: Report[], outcome: 'kept' | 'suspended') =>
  list.filter((r) => !r.outcome).forEach((r) => batch.update(doc(db, 'reports', r.id), { status: 'closed', outcome, closedBy: by.uid, closedAt: serverTimestamp() }));

/** As marcas de aparelho e de e-mail são da suspensão de antes: o app da pessoa refaz as que ainda valerem. */
async function dropMarks(batch: WriteBatch, uid: string) {
  (await getDocs(query(collection(db, 'suspendedMarks'), where('uid', '==', uid), limit(20)))).forEach((d) => batch.delete(d.ref));
}

/** A suspensão, a cópia no perfil, a saída do Ranking, as denúncias dela e o registro entram juntos, ou nada entra. */
export async function suspend(by: Who, to: Person, { until, again, reason }: Pick<Suspension, 'until' | 'again' | 'reason'>) {
  const batch = writeBatch(db);
  const end = until ? Timestamp.fromDate(until) : NEVER;
  const [profile, open] = await Promise.all([getDoc(doc(db, 'users', to.id)), getDocs(query(reports(), where('authorId', '==', to.id), limit(300))), dropMarks(batch, to.id)]);
  batch.set(doc(db, 'suspensions', to.id), { until: end, again, reason, name: to.name.slice(0, 80), by: by.uid, at: serverTimestamp() });
  if (profile.exists()) batch.update(profile.ref, { suspendedUntil: end });
  batch.delete(doc(db, 'ranking', to.id));
  close(batch, by, open.docs.map((d) => toReport(d.id, d.data())), 'suspended');
  note(batch, by, 'suspend', to, `Suspensa ${until ? `até ${br(until)}` : 'sem prazo'}, ${again ? 'pode' : 'não pode'} criar outra conta. ${reason}`.slice(0, 200));
  await batch.commit();
}

export async function restore(by: Who, to: Person) {
  const batch = writeBatch(db);
  await dropMarks(batch, to.id);
  batch.delete(doc(db, 'suspensions', to.id));
  const profile = await getDoc(doc(db, 'users', to.id));
  if (profile.exists()) batch.update(profile.ref, { suspendedUntil: deleteField() });
  note(batch, by, 'restore', to, 'Conta reativada');
  await batch.commit();
}

/** Nada de errado: as denúncias daquele post fecham, e a conta segue como está. */
export async function dismiss(by: Who, c: Case) {
  const batch = writeBatch(db);
  close(batch, by, c.reports, 'kept');
  note(batch, by, 'report', c.author, `Denúncia arquivada: ${c.reports[0].reason}`);
  await batch.commit();
}

export async function saveDownloads(by: Who, ios: number, android: number) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'panel', 'downloads'), { ios, android, by: by.uid, at: serverTimestamp() });
  note(batch, by, 'downloads', null, `App Store ${ios}, Google Play ${android}`);
  await batch.commit();
}

const ai = () => doc(db, 'panel', 'ai');
export const readAi = async () => settingsOf((await getDoc(ai())).data());
export async function saveAi(by: Who, to: Settings, detail: string) {
  const batch = writeBatch(db);
  batch.set(ai(), { ...to, by: by.uid, at: serverTimestamp() });
  note(batch, by, 'ai', { id: null, name: 'IA' }, detail);
  await batch.commit();
}

/** `at` nulo: o servidor da IA nunca deu sinal. */
export async function readAiState(): Promise<AiState & { at: Date | null }> {
  const d = (await getDocFromServer(doc(db, 'panel', 'aiState'))).data();
  return { ...aiStateOf(d, new Date()), at: date(d?.at) };
}
export type Answer = { text: string; fail: string; model: string; cost: number; ms: number };
/** Pede um teste à IA e espera a resposta dela. `null`: ninguém respondeu a tempo. */
export async function testAi(by: Who, job: Job, prompt: string, waitMs: number): Promise<Answer | null> {
  const id = random(12);
  await setDoc(doc(db, 'panel', 'aiTest'), { id, job, prompt, by: by.uid, at: serverTimestamp() });
  return new Promise((done, fail) => {
    const end = (a: Answer | null) => (clearTimeout(timer), off(), done(a));
    const timer = setTimeout(() => end(null), waitMs);
    const off = onSnapshot(doc(db, 'panel', 'aiAnswer'), (s) => {
      const d = s.data();
      if (d?.id === id) end({ text: text(d.text), fail: d.fail ? (FAILS[d.fail as Fail] ?? FAILS.erro) : '', model: text(d.model), cost: Number(d.cost), ms: Number(d.ms) });
    }, (e) => (clearTimeout(timer), fail(e)));
  });
}

const bridge = () => doc(db, 'panel', 'bridge');
const VPS = { id: null, name: 'VPS' };
/** `at` nulo: a VPS ligada agora ainda não deu sinal. `now` é o que a CLI está usando. */
export type Bridge = { linked: boolean; at: Date | null; on: boolean; version: string; now: CliChoice; choice: CliChoice };
export async function readBridge(): Promise<Bridge> {
  const [link, state, choice] = (await Promise.all([bridge(), doc(db, 'panel', 'bridgeState'), doc(db, 'panel', 'cli')].map((d) => getDocFromServer(d)))).map((d) => d.data());
  // O sinal de uma VPS que já foi trocada não conta.
  const own = link && state?.by === link.uid ? state : undefined;
  return { linked: link !== undefined, at: date(own?.at), on: own?.cli?.on === true, version: text(own?.cli?.version), now: choiceOf(own?.cli), choice: choiceOf(choice) };
}

const random = (bytes: number) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** Cria a conta da VPS, faz dela a única que vale e devolve o código para colar lá. A senha não fica guardada em lugar nenhum daqui. */
export async function linkBridge(by: Who): Promise<string> {
  const { apiKey, projectId } = auth.app.options;
  const app = initializeApp(auth.app.options, 'ponte');
  try {
    const side = initializeAuth(app, { persistence: inMemoryPersistence });
    if (location.hostname === 'localhost') connectAuthEmulator(side, 'http://localhost:9099', { disableWarnings: true });
    const [email, password] = [`ponte-${random(6)}@ponte.fitmeleon.com`, `Vps-${random(24)}`];
    const { user } = await createUserWithEmailAndPassword(side, email, password);
    try {
      const batch = writeBatch(db);
      batch.set(bridge(), { uid: user.uid, by: by.uid, at: serverTimestamp() });
      note(batch, by, 'ai', VPS, 'Código novo para ligar a VPS');
      await batch.commit();
    } catch (e) {
      await user.delete().catch(() => {});
      throw e;
    }
    return packPass({ apiKey: String(apiKey), projectId: String(projectId), email, password });
  } finally {
    await deleteApp(app);
  }
}

export async function unlinkBridge(by: Who) {
  const batch = writeBatch(db);
  batch.delete(bridge());
  batch.delete(doc(db, 'panel', 'bridgeState'));
  note(batch, by, 'ai', VPS, 'VPS desligada do painel');
  await batch.commit();
}

export async function saveCli(by: Who, to: CliChoice) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'panel', 'cli'), { ...to, by: by.uid, at: serverTimestamp() });
  note(batch, by, 'ai', { id: null, name: 'Claude CLI' }, `Modelo ${CLI_MODELS[to.model]}, esforço ${CLI_EFFORTS[to.effort].toLowerCase()}`);
  await batch.commit();
}

const toEntry = (d: DocumentData): Entry => ({ byName: text(d.byName), at: date(d.at), targetName: text(d.targetName), detail: text(d.detail) });
export type Entry = { byName: string; at: Date | null; targetName: string; detail: string };
export async function readLog(): Promise<Entry[]> {
  const found = await getDocs(query(collection(db, 'panelLog'), orderBy('at', 'desc'), limit(100)));
  return found.docs.map((d) => toEntry(d.data()));
}
