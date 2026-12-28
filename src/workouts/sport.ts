import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, setDoc, Timestamp, type DocumentData } from 'firebase/firestore';
import { useEffect, useSyncExternalStore } from 'react';

import { firebase, isFirebaseConfigured } from '@/lib/firebase';
import { latest, moved, toChoice, toMySports, type MySports, type Sport, type SportChoice } from './sports';

/**
 * O esporte aberto, o último escolhido e os esportes da página.
 * `open` é a tela que a aba Treinos mostra: um esporte, ou `null` para a página com todos. Vale só enquanto o app está aberto.
 * `choice` e `mine` ficam no banco, para valer em qualquer aparelho, e no aparelho, para vir na hora e sem internet. `null` é quem
 * ainda não escolheu.
 * `read`: o banco já respondeu. Antes disso não dá para saber se a pessoa nunca escolheu; `failed` é quando ele não respondeu.
 */
type State = { uid: string | undefined; choice: SportChoice | null; mine: MySports | null; open: Sport | null; read: 'loading' | 'done' | 'failed' };

const empty = (uid: string | undefined): State => ({ uid, choice: null, mine: null, open: null, read: 'loading' });
let state = empty(undefined);
const listeners = new Set<() => void>();
const show = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

type Found = Pick<State, 'choice' | 'mine'>;
const key = (uid: string | undefined) => `fitmeleon.tipo.${uid ?? 'aparelho'}`;
const mineKey = (uid: string | undefined) => `fitmeleon.esportes.${uid ?? 'aparelho'}`;
const settings = (uid: string) => doc(firebase().db, 'users', uid, 'private', 'settings');

const readKey = async (k: string) => {
  try {
    return JSON.parse((await AsyncStorage.getItem(k)) ?? 'null');
  } catch {
    return null;
  }
};
const readLocal = async (uid: string | undefined): Promise<Found> => {
  const [choice, mine] = await Promise.all([readKey(key(uid)), readKey(mineKey(uid))]);
  return { choice: toChoice(choice?.sport, choice?.at), mine: toMySports(mine?.list, mine?.fixed, mine?.at) };
};
const writeLocal = (k: string, value: SportChoice | MySports) => AsyncStorage.setItem(k, JSON.stringify(value)).catch(() => {});

const fromServer = (d: DocumentData | undefined): Found => ({
  choice: toChoice(d?.sport, d?.sportAt?.toMillis?.()),
  mine: toMySports(d?.sports, d?.sportsFixed, d?.sportsAt?.toMillis?.()),
});
/** Sem internet a gravação se perde quando o app fecha; o aparelho lembra e tenta de novo na próxima abertura. */
const writeServer = (uid: string, fields: DocumentData) => setDoc(settings(uid), fields, { merge: true }).catch(() => {});
const writeChoice = (uid: string, { sport, at }: SportChoice) => writeServer(uid, { sport, sportAt: Timestamp.fromMillis(at) });
const writeMine = (uid: string, { list, fixed, at }: MySports) => writeServer(uid, { sports: list, sportsFixed: fixed, sportsAt: Timestamp.fromMillis(at) });

async function load(uid: string | undefined) {
  if (state.uid !== uid) show(empty(uid));
  // A pessoa pode escolher enquanto o app ainda lê: a escolha dela é a mais nova e ganha das outras.
  const settle = (found: Found, read: State['read']) => {
    if (state.uid === uid) show({ ...state, choice: latest(state.choice, found.choice), mine: latest(state.mine, found.mine), read });
  };
  const local = await readLocal(uid);
  const account = uid !== undefined && isFirebaseConfigured;
  settle(local, account ? 'loading' : 'done');
  if (!account) return;
  let server: Found;
  try {
    server = fromServer((await getDoc(settings(uid))).data());
  } catch {
    if (state.uid === uid) show({ ...state, read: 'failed' });
    return;
  }
  settle(server, 'done');
  if (state.uid !== uid) return;
  const { choice, mine } = state;
  if (choice && choice.at > (server.choice?.at ?? -1)) writeChoice(uid, choice);
  if (choice && choice.at > (local.choice?.at ?? -1)) writeLocal(key(uid), choice);
  if (mine && mine.at > (server.mine?.at ?? -1)) writeMine(uid, mine);
  if (mine && mine.at > (local.mine?.at ?? -1)) writeLocal(mineKey(uid), mine);
}

/** Uma vez só, nas abas: troca de conta troca também os esportes e volta para a página. */
export function useSportSync(uid: string | undefined) {
  useEffect(() => {
    load(uid);
  }, [uid]);
}

/** Abre a tela do esporte e lembra dele. */
export function chooseSport(sport: Sport) {
  const choice = { sport, at: Date.now() };
  show({ ...state, choice, open: sport });
  writeLocal(key(state.uid), choice);
  if (state.uid) writeChoice(state.uid, choice);
}

/** Volta para a página com todos os esportes. */
export const leaveSport = () => show({ ...state, open: null });

function setMine(mine: MySports) {
  show({ ...state, mine });
  writeLocal(mineKey(state.uid), mine);
  if (state.uid) writeMine(state.uid, mine);
}
/** A primeira escolha, ou a página de quem já usava o app. */
export const startSports = (list: Sport[]) => setMine({ list, fixed: false, at: Date.now() });
/** `shown` é a ordem na tela: ao arrumar, ela passa a ser a da pessoa. */
export const placeSport = (shown: Sport[], sport: Sport, to: number) => setMine({ list: moved(shown, sport, to), fixed: true, at: Date.now() });
export function addSport(sport: Sport) {
  const list = state.mine?.list ?? [];
  if (!list.includes(sport)) setMine({ list: [...list, sport], fixed: state.mine?.fixed ?? false, at: Date.now() });
}
/** O último cartão não sai: sem nenhum, a página não teria o que mostrar. Os treinos daquele esporte continuam guardados. */
export function removeSport(sport: Sport) {
  if (!state.mine || state.mine.list.length < 2) return;
  setMine({ ...state.mine, list: state.mine.list.filter((s) => s !== sport), at: Date.now() });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** O último esporte aberto. */
export const useSport = (): Sport | null => useSyncExternalStore(subscribe, () => state.choice?.sport ?? null, () => null);

/** O esporte na tela da aba Treinos; `null` é a página com todos. */
export const useOpenSport = (): Sport | null => useSyncExternalStore(subscribe, () => state.open, () => null);

export const useMySports = (): MySports | null => useSyncExternalStore(subscribe, () => state.mine, () => null);
export const useSportsRead = (): State['read'] => useSyncExternalStore(subscribe, () => state.read, () => 'loading' as const);
