import { doc, getDoc, increment, serverTimestamp, writeBatch } from 'firebase/firestore';
import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { firebase } from '@/lib/firebase';
import { useDemo } from '@/profile/demo';
import { demo, useDemoFeed } from './demo';

/** Um post ou um comentário dele. */
export type Liked = { postId: string; commentId?: string; likes: number };

/**
 * O que a pessoa curtiu, numa memória só para o app inteiro: o feed, o post aberto e as respostas mostram sempre o mesmo.
 * `shown` é o que está na tela; `saved`, o que o banco tem, ou `null` enquanto não se sabe.
 */
type Entry = { shown: boolean; saved: boolean | null; busy: boolean };
const entries = new Map<string, Entry>();
const reading = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

const pathOf = (t: Pick<Liked, 'postId' | 'commentId'>) => (t.commentId ? `posts/${t.postId}/comments/${t.commentId}` : `posts/${t.postId}`);
const keyOf = (uid: string, path: string) => `${uid}/${path}`;
const mark = (uid: string, path: string) => doc(firebase().db, `${path}/likes/${uid}`);

function know(uid: string, target: Liked): Promise<void> | null {
  const path = pathOf(target);
  const key = keyOf(uid, path);
  if (entries.has(key)) return null;
  // Sem nenhuma curtida, a da pessoa também não está lá: não precisa perguntar.
  if (target.likes <= 0) {
    entries.set(key, { shown: false, saved: false, busy: false });
    return null;
  }
  const old = reading.get(key);
  if (old) return old;
  const work = getDoc(mark(uid, path))
    .then((snap) => {
      if (!entries.has(key)) entries.set(key, { shown: snap.exists(), saved: snap.exists(), busy: false });
      tell();
    })
    .catch(() => {})
    .finally(() => reading.delete(key));
  reading.set(key, work);
  return work;
}

/** Descobre o que a pessoa já curtiu nessa lista. `null` quando já se sabe tudo e a lista pode aparecer na hora. */
export function knowLikes(uid: string, targets: Liked[]): Promise<unknown> | null {
  const works = targets.map((t) => know(uid, t)).filter((w) => w !== null);
  return works.length > 0 ? Promise.all(works) : null;
}

/** Leva ao banco o que está na tela. Toques seguidos viram uma gravação de cada vez, até os dois ficarem iguais. */
async function sync(uid: string, path: string, entry: Entry) {
  if (entry.busy) return;
  entry.busy = true;
  const before = entry.saved ?? false;
  let tries = 0;
  while (entry.saved !== entry.shown) {
    try {
      if (entry.saved === null) {
        entry.saved = (await getDoc(mark(uid, path))).exists();
        continue;
      }
      const on = entry.shown;
      const batch = writeBatch(firebase().db);
      if (on) batch.set(mark(uid, path), { createdAt: serverTimestamp(), by: uid });
      else batch.delete(mark(uid, path));
      batch.update(doc(firebase().db, path), { likeCount: increment(on ? 1 : -1) });
      await batch.commit();
      entry.saved = on;
    } catch {
      // Recusado: o banco pode já ter a curtida, feita em outro aparelho. Confere uma vez antes de desistir.
      tries += 1;
      if (tries > 1) entry.shown = entry.saved ?? before;
      if (tries > 1) break;
      entry.saved = null;
    }
  }
  entry.busy = false;
  tell();
}

function toggle(uid: string, path: string) {
  const key = keyOf(uid, path);
  const entry = entries.get(key) ?? { shown: false, saved: null, busy: false };
  entry.shown = !entry.shown;
  entries.set(key, entry);
  tell();
  void sync(uid, path, entry);
}

/** Se a pessoa curtiu, e o toque que muda isso. O número vem do post ou do comentário. */
export function useLike(target: Liked, uid: string | undefined): { on: boolean; toggle: () => void } {
  const sample = useDemo();
  const example = useDemoFeed();
  const { postId, commentId, likes } = target;
  const path = pathOf(target);
  const on = useSyncExternalStore(
    listen,
    useCallback(() => (uid ? (entries.get(keyOf(uid, path))?.shown ?? false) : false), [path, uid]),
    () => false,
  );
  useEffect(() => {
    if (!sample && uid) void know(uid, { postId, commentId, likes });
  }, [commentId, likes, postId, sample, uid]);

  if (sample) {
    const mine = example.liked.includes(commentId ?? postId);
    return { on: mine, toggle: () => (commentId ? demo.likeComment(postId, commentId, !mine) : demo.like(postId, !mine)) };
  }
  return { on, toggle: () => uid && toggle(uid, path) };
}
