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

/** Põe o selo dourado no perfil de quem entrou e tira de quem deixou a lista. */
export async function goldSeals(uid: string) {
  const mine = doc(db, 'users', uid);
  const me = await getDoc(mine);
  if (me.exists() && me.data().owner !== true) await writeBatch(db).update(mine, { owner: true }).commit();
  const others = await getDocs(query(collection(db, 'users'), where('owner', '==', true)));
  // As regras recusam tirar o selo de quem ainda é dono.
  await Promise.allSettled(others.docs.filter((d) => d.id !== uid).map((d) => writeBatch(db).update(d.ref, { owner: deleteField() }).commit()));
}

export type Overview = {
  accounts: number; today: number; week: number; month: number; ios: number; android: number; posts: number; reports: number;
  arrivals: { from: Date; to: Date; count: number }[];
  downloads: { ios: number; android: number; at: Date | null } | null;
};
export async function readOverview(now: Date): Promise<Overview> {
  const since = (at: Date) => where('lastAt', '>=', at);
  const [accounts, today, week, month, ios, android, posts, reports, arrivals, saved] = await Promise.all([
    count('usage'), count('usage', since(startOfDay(now))), count('usage', since(daysAgo(now, 7))), count('usage', since(daysAgo(now, 30))),
    count('usage', where('platform', '==', 'ios')), count('usage', where('platform', '==', 'android')),
    count('posts', where('visibility', '==', 'public'), where('createdAt', '>=', daysAgo(now, 7))),
    count('reports', where('status', '==', 'open')),
    Promise.all(weeks(now, 12).map(async (w) => ({ ...w, count: await count('usage', where('firstAt', '>=', w.from), where('firstAt', '<', w.to)) }))),
    getDoc(doc(db, 'panel', 'downloads')),
  ]);
  const d = saved.data();
  return { accounts, today, week, month, ios, android, posts, reports, arrivals, downloads: d ? { ios: Number(d.ios), android: Number(d.android), at: date(d.at) } : null };
}

export type Subscription = { plan: Plan; cycle: Cycle; startedAt: Date | null; until: Date | null };
export type Person = { id: string; name: string; username: string; badge: Badge | null; subscription: Subscription | null; lastAt: Date | null };

const toSubscription = (d: DocumentData): Subscription => ({ plan: d.plan === 'pro' ? 'pro' : 'plus', cycle: d.cycle in CYCLES ? d.cycle : 'custom', startedAt: date(d.startedAt), until: date(d.until) });
export const isActive = (s: Subscription, now: Date) => !s.until || s.until > now;

async function toPerson(id: string, d: DocumentData | undefined, plan?: DocumentData): Promise<Person> {
  const [sub, use] = await Promise.all([plan ?? getDoc(doc(db, 'subscriptions', id)).then((s) => s.data()), getDoc(doc(db, 'usage', id)).then((s) => s.data())]);
  return { id, name: text(d?.name) || 'Sem perfil', username: text(d?.username), badge: badgeOf(d, Date.now()), subscription: sub ? toSubscription(sub) : null, lastAt: date(use?.lastAt) };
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

/** Pelo começo do @ ou do nome. Sem busca, os perfis mais novos. */
export async function readPeople(search: string): Promise<Person[]> {
  const users = collection(db, 'users');
  const from = (field: string, v: string) => getDocs(query(users, orderBy(field), startAt(v), endAt(`${v}\uf8ff`), limit(20)));
  const typed = search.trim().replace(/^@/, '');
  const found = typed
    ? await Promise.all([from('username', typed.toLowerCase()), ...new Set([typed, typed[0].toUpperCase() + typed.slice(1)])].map((v) => (typeof v === 'string' ? from('name', v) : v)))
    : [await getDocs(query(users, orderBy('createdAt', 'desc'), limit(30)))];
  const all = new Map(found.flatMap((f) => f.docs).map((d) => [d.id, d.data()]));
  return Promise.all([...all].map(([id, d]) => toPerson(id, d)));
}

type Who = { uid: string; name: string };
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
