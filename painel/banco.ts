import { initializeApp } from 'firebase/app';
import { browserPopupRedirectResolver, browserSessionPersistence, connectAuthEmulator, initializeAuth, type Auth } from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, deleteField, doc, documentId, endAt, getCountFromServer, getDoc, getDocs, getFirestore, limit, orderBy, query, serverTimestamp,
  startAt, Timestamp, where, writeBatch, type DocumentData, type Firestore, type QueryConstraint, type WriteBatch,
} from 'firebase/firestore';

import { badgeOf, PLANS, type Badge, type Plan } from '../src/profile/badge.ts';
import { CYCLES, daysAgo, startOfDay, weeks, type Cycle } from './contas.ts';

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
export type Person = { id: string; name: string; username: string; photo: string | null; badge: Badge | null; since: Date | null; subscription: Subscription | null; firstAt: Date | null; lastAt: Date | null; device: string };

const toSubscription = (d: DocumentData): Subscription => ({ plan: d.plan === 'pro' ? 'pro' : 'plus', cycle: d.cycle in CYCLES ? d.cycle : 'custom', startedAt: date(d.startedAt), until: date(d.until) });
export const isActive = (s: Subscription, now: Date) => !s.until || s.until > now;

const OUR_FILES = 'https://firebasestorage.googleapis.com/';
const SYSTEMS: Record<string, string> = { ios: 'iPhone', android: 'Android', web: 'Navegador' };

async function toPerson(id: string, d: DocumentData | undefined, plan?: DocumentData): Promise<Person> {
  const [sub, use] = await Promise.all([plan ?? getDoc(doc(db, 'subscriptions', id)).then((s) => s.data()), getDoc(doc(db, 'usage', id)).then((s) => s.data())]);
  const photo = text(d?.photoUrl);
  return {
    id, name: text(d?.name) || 'Sem perfil', username: text(d?.username), photo: photo.startsWith(OUR_FILES) ? photo : null, badge: badgeOf(d, Date.now()), since: date(d?.createdAt),
    subscription: sub ? toSubscription(sub) : null, firstAt: date(use?.firstAt), lastAt: date(use?.lastAt),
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
const note = (batch: WriteBatch, by: Who, action: 'plan' | 'remove' | 'downloads', target: { id: string; name: string } | null, detail: string) =>
  batch.set(doc(collection(db, 'panelLog')), { by: by.uid, byName: by.name.slice(0, 80), at: serverTimestamp(), action, target: target?.id ?? null, targetName: (target?.name ?? '').slice(0, 80), detail });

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

export async function saveDownloads(by: Who, ios: number, android: number) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'panel', 'downloads'), { ios, android, by: by.uid, at: serverTimestamp() });
  note(batch, by, 'downloads', null, `App Store ${ios}, Google Play ${android}`);
  await batch.commit();
}

export type Entry = { byName: string; at: Date | null; targetName: string; detail: string };
export async function readLog(): Promise<Entry[]> {
  const found = await getDocs(query(collection(db, 'panelLog'), orderBy('at', 'desc'), limit(100)));
  return found.docs.map((d) => ({ byName: text(d.data().byName), at: date(d.data().at), targetName: text(d.data().targetName), detail: text(d.data().detail) }));
}
