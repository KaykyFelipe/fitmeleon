import { collection, deleteDoc, doc, getCountFromServer, limit, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { notify } from '@/components/toast';
import { firebase } from '@/lib/firebase';
import { haptic } from '@/lib/haptics';
import { remote, type Loaded, type Remote } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { useClosed } from '@/profile/faces';
import type { FollowStatus } from '@/types/models';
import { withTimeout } from '@/workouts/save';
import { useBlocks } from './data';
import { demo, useDemoFeed } from './demo';

/** Seguir pessoas (docs/especificacao.md, seção 3). Em conta pública vale na hora; em conta privada vira um pedido, que a pessoa aceita ou recusa. */

type Follows = ReadonlyMap<string, FollowStatus>;
const follows = () => collection(firebase().db, 'follows');
const followDoc = (from: string, to: string) => doc(follows(), `${from}_${to}`);

/** Quem a conta aberta segue, em uma memória só: o feed, a foto aberta e os menus mostram sempre o mesmo. */
let known: { uid: string; list: Follows | null; stop: () => void } | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

function watch(uid: string) {
  if (known?.uid === uid) return;
  known?.stop();
  const mine: NonNullable<typeof known> = { uid, list: null, stop: () => {} };
  known = mine;
  mine.stop = onSnapshot(
    query(follows(), where('followerId', '==', uid)),
    (snap) => {
      mine.list = new Map(snap.docs.map((d) => [String(d.data().followeeId), d.data().status === 'accepted' ? 'accepted' : 'pending']));
      tell();
    },
    // Saiu da conta ou o banco recusou: a próxima tela tenta de novo.
    () => {
      if (known === mine) known = null;
    },
  );
}

/** Quem a pessoa segue ou pediu para seguir, ou `null` enquanto não se sabe. */
export function useFollows(uid: string | undefined): Follows | null {
  const sample = useDemo();
  const example = useDemoFeed();
  const listen = useCallback(
    (l: () => void) => {
      listeners.add(l);
      if (uid && !sample) watch(uid);
      return () => void listeners.delete(l);
    },
    [sample, uid],
  );
  const real = useSyncExternalStore(listen, () => (uid && known?.uid === uid ? known.list : null), () => null);
  return sample ? example.following : real;
}

export type FollowState = FollowStatus | 'none';
type Person = { id: string; name: string };

/** O estado e o toque de Seguir. `null` na própria conta, enquanto não se sabe e em quem ainda não tem perfil. */
export function useFollow({ id, name }: Person, uid: string | undefined): { state: FollowState; /** O que se perde ao deixar de seguir, se alguma coisa. */ warning: string | undefined; press: (told?: boolean) => Promise<void> } | null {
  const sample = useDemo();
  const all = useFollows(uid);
  const closed = useClosed(id);
  if (id === (sample ? 'eu' : uid) || !all) return null;
  const state = all.get(id) ?? 'none';
  if (state === 'none' && (closed === undefined || closed === null)) return null;
  const press = async (told = false) => {
    const next: FollowState = state !== 'none' ? 'none' : closed ? 'pending' : 'accepted';
    if (next !== 'none') haptic.success();
    // No menu não há botão para mudar de nome: um aviso conta o que aconteceu.
    const say = () => told && notify({ none: state === 'pending' ? 'Pedido cancelado' : `Você deixou de seguir ${name}`, pending: `Pedido enviado para ${name}`, accepted: `Você segue ${name}` }[next]);
    if (sample) {
      demo.follow(id, next);
      return void say();
    }
    if (!uid) return;
    try {
      // O Firestore muda a tela na hora e desfaz se o servidor recusar.
      await withTimeout(next === 'none' ? deleteDoc(followDoc(uid, id)) : setDoc(followDoc(uid, id), { followerId: uid, followeeId: id, status: next, createdAt: serverTimestamp() }));
      say();
    } catch (error) {
      // Sem internet, a mudança fica guardada e sai depois.
      if (!(error instanceof Error && error.message === 'tempo esgotado')) notify('Não deu certo. Tente de novo em instantes.', { bad: true });
    }
  };
  const warning = closed ? 'O perfil é privado: para voltar a seguir, vai ser preciso um novo pedido.' : undefined;
  return { state, warning, press };
}

export type Follower = { id: string; status: FollowStatus; at: number };
const MAX_FOLLOWERS = 100;

/** Quem segue outra pessoa, ou quem ela segue: só quem já foi aceito. Vale também para conta privada. */
export function useCircle(id: string | undefined, side: 'followers' | 'following', viewer: string | undefined): Remote<string[]> {
  const sample = useDemo();
  const { hidden } = useBlocks(sample ? undefined : viewer);
  const [state, setState] = useState<Loaded<string[]> | null>(null);
  const [mine, theirs] = side === 'followers' ? ['followeeId', 'followerId'] : ['followerId', 'followeeId'];
  const key = id && `${id} ${side}`;
  useEffect(() => {
    if (sample || !id) return;
    return onSnapshot(
      query(follows(), where(mine, '==', id), where('status', '==', 'accepted'), limit(MAX_FOLLOWERS)),
      (snap) => setState({ uid: `${id} ${side}`, value: snap.docs.map((d) => String(d.data()[theirs])) }),
      () => setState({ uid: `${id} ${side}`, error: true }),
    );
  }, [id, mine, sample, side, theirs]);
  if (sample) return { status: 'ready', value: ['demo-lu', 'demo-nina', 'demo-rafa'].filter((p) => p !== id) };
  const found = remote(state, key);
  return found.status === 'ready' ? { status: 'ready', value: found.value.filter((p) => !hidden.has(p)) } : found;
}

/** Quem segue a pessoa e quem pediu para seguir: os pedidos primeiro, depois os mais novos. */
export function useFollowers(uid: string | undefined): Remote<Follower[]> {
  const sample = useDemo();
  const example = useDemoFeed();
  const { hidden } = useBlocks(sample ? undefined : uid);
  const [state, setState] = useState<Loaded<Follower[]> | null>(null);
  useEffect(() => {
    if (sample || !uid) return;
    return onSnapshot(
      query(follows(), where('followeeId', '==', uid), limit(MAX_FOLLOWERS)),
      (snap) =>
        setState({
          uid,
          value: snap.docs.map((d) => {
            const f = d.data({ serverTimestamps: 'estimate' });
            return { id: String(f.followerId), status: f.status === 'accepted' ? 'accepted' : 'pending', at: Number(f.createdAt?.toMillis?.() ?? 0) };
          }),
        }),
      () => setState({ uid, error: true }),
    );
  }, [sample, uid]);
  return useMemo(() => {
    const found: Remote<Follower[]> = sample ? { status: 'ready', value: example.followers } : remote(state, uid);
    if (found.status !== 'ready') return found;
    const first = (f: Follower) => (f.status === 'pending' ? 0 : 1);
    return { status: 'ready', value: found.value.filter((f) => !hidden.has(f.id)).sort((a, b) => first(a) - first(b) || b.at - a.at) };
  }, [example.followers, hidden, sample, state, uid]);
}

/** Aceitar ou recusar um pedido. */
export function answerFollow(uid: string | undefined, id: string, yes: boolean, sample: boolean): Promise<void> {
  if (sample) return Promise.resolve(demo.answer(id, yes));
  if (!uid) return Promise.resolve();
  return withTimeout(yes ? updateDoc(followDoc(id, uid), { status: 'accepted' }) : deleteDoc(followDoc(id, uid)));
}

/** Se esta pessoa já segue quem está vendo: é o que troca Seguir por Seguir de volta. */
export function useFollowsMe(id: string | undefined, uid: string | undefined): boolean {
  const sample = useDemo();
  const example = useDemoFeed();
  const [state, setState] = useState<{ key: string; yes: boolean } | null>(null);
  const key = `${id} ${uid}`;
  useEffect(() => {
    if (sample || !id || !uid || id === uid) return;
    return onSnapshot(followDoc(id, uid), (snap) => setState({ key, yes: snap.data()?.status === 'accepted' }), () => {});
  }, [id, key, sample, uid]);
  return sample ? example.followers.some((f) => f.id === id && f.status === 'accepted') : state?.key === key && state.yes;
}

/** Quantas pessoas seguem esta ou, com `followerId`, quantas ela segue. Sem servidor para guardar a conta, ela é feita ao abrir o perfil. */
export function useFollowerCount(uid: string | undefined, side: 'followeeId' | 'followerId' = 'followeeId'): number | null {
  const [state, setState] = useState<{ uid: string; count: number } | null>(null);
  useEffect(() => {
    if (!uid) return;
    let alive = true;
    getCountFromServer(query(follows(), where(side, '==', uid), where('status', '==', 'accepted'))).then(
      (found) => alive && setState({ uid, count: found.data().count }),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [side, uid]);
  return state && state.uid === uid ? state.count : null;
}
