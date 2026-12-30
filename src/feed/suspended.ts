import { collection, onSnapshot, query, Timestamp, where } from 'firebase/firestore';
import { useEffect, useSyncExternalStore } from 'react';

import { firebase } from '@/lib/firebase';

/** Quem está suspenso some do feed, dos comentários e das listas. Uma busca só para o app inteiro. */
const NOBODY: ReadonlySet<string> = new Set();
let ids = NOBODY;
let users = 0;
let stop: (() => void) | null = null;
const listeners = new Set<() => void>();
const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const tell = (next: ReadonlySet<string>) => {
  ids = next;
  listeners.forEach((l) => l());
};

export function useSuspended(uid: string | undefined): ReadonlySet<string> {
  useEffect(() => {
    if (!uid) return;
    users += 1;
    stop ??= onSnapshot(
      query(collection(firebase().db, 'users'), where('suspendedUntil', '>', Timestamp.now())),
      (snap) => tell(new Set(snap.docs.map((d) => d.id))),
      () => {},
    );
    return () => {
      users -= 1;
      if (users > 0) return;
      stop?.();
      stop = null;
    };
  }, [uid]);
  return useSyncExternalStore(listen, () => ids, () => NOBODY);
}
