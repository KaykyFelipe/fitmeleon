import { collection, getCountFromServer, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { firebase } from '@/lib/firebase';
import { useMyProfile, type Remote } from '@/profile/data';
import { DEMO_BADGES, demoName, useDemo } from '@/profile/demo';
import type { Profile } from '@/profile/types';
import { cleanUsername } from '@/profile/username';

/** O perfil público de outra pessoa; `null` em quem não tem um salvo ou excluiu a conta. */
export function usePerson(id: string): Remote<Profile | null> {
  const sample = useDemo();
  const found = useMyProfile(sample ? undefined : id);
  if (!sample) return found;
  const name = demoName(id);
  if (!name) return { status: 'ready', value: null };
  return {
    status: 'ready',
    value: { name, username: cleanUsername(name), bio: 'Um treino de cada vez.', photoUrl: null, badge: DEMO_BADGES[id] ?? null, privateAccount: id === 'demo-theo', followers: 128, following: 96 },
  };
}

/** Quantos posts da pessoa quem está vendo pode abrir. Sem servidor para guardar a conta, ela é feita ao abrir o perfil. */
export function usePostCount(id: string | undefined, accepted: boolean): number | null {
  const [state, setState] = useState<{ key: string; count: number } | null>(null);
  const key = `${id} ${accepted}`;
  useEffect(() => {
    if (!id) return;
    let alive = true;
    const of = (visibility: string) =>
      getCountFromServer(query(collection(firebase().db, 'posts'), where('authorId', '==', id), where('visibility', '==', visibility))).then((found) => found.data().count);
    Promise.all([of('public'), accepted ? of('followers') : 0]).then(
      ([open, closed]) => alive && setState({ key: `${id} ${accepted}`, count: open + closed }),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [accepted, id]);
  return state && state.key === key ? state.count : null;
}
