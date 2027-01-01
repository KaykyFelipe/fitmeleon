import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { firebase } from '@/lib/firebase';
import { remote, text, type Loaded, type Remote } from '@/profile/data';
import { DEMO_NAMES, useDemo } from '@/profile/demo';
import { cleanUsername } from '@/profile/username';
import { useBlocks } from './data';

export type Found = { id: string; name: string; username: string };
/** Com uma letra só, a lista seria de qualquer pessoa. */
export const MIN_SEARCH = 2;
const MOST = 20;
/** Espera a pessoa parar de digitar: cada busca é uma leitura no banco. */
const PAUSE_MS = 300;

/** Quem tem o @ que começa com o que foi digitado. Bloqueados, suspensos e a própria pessoa ficam de fora. */
export function usePeople(uid: string | undefined, start: string): Remote<Found[]> {
  const sample = useDemo();
  const { hidden } = useBlocks(sample ? undefined : uid);
  const [state, setState] = useState<Loaded<Found[]> | null>(null);
  useEffect(() => {
    if (sample || !uid || start.length < MIN_SEARCH) return;
    let alive = true;
    const timer = setTimeout(() => {
      getDocs(query(collection(firebase().db, 'users'), where('username', '>=', start), where('username', '<=', `${start}\uf8ff`), orderBy('username'), limit(MOST))).then(
        (snap) => {
          if (!alive) return;
          // Sem internet, "ninguém" pode ser só falta de cópia no aparelho.
          if (snap.empty && snap.metadata.fromCache) return setState({ uid: start, error: true });
          setState({ uid: start, value: snap.docs.map((d) => ({ id: d.id, name: text(d.data().name) || 'Alguém', username: text(d.data().username) })) });
        },
        () => alive && setState({ uid: start, error: true }),
      );
    }, PAUSE_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [sample, start, uid]);
  if (sample) {
    const all = Object.entries(DEMO_NAMES).map(([id, name]) => ({ id, name, username: cleanUsername(name) }));
    return { status: 'ready', value: all.filter((p) => p.username.startsWith(start)) };
  }
  const found = remote(state, start);
  return found.status === 'ready' ? { status: 'ready', value: found.value.filter((p) => p.id !== uid && !hidden.has(p.id)) } : found;
}
