import { doc, getDocFromServer, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { firebase } from '@/lib/firebase';
import type { Sex } from '@/onboarding/flow';
import { withTimeout } from '@/workouts/save';
import { num, remote, text, type Loaded, type Remote } from './data';
import type { Profile } from './types';

/** O @ é o id do documento: por isso dois iguais não cabem no banco. */
export const nameDoc = (username: string) => doc(firebase().db, 'usernames', username);
const answers = (uid: string) => doc(firebase().db, 'users', uid, 'private', 'onboarding');
const body = (uid: string) => doc(firebase().db, 'users', uid, 'private', 'body');

/** Outra pessoa ficou com o @ entre a conferência e a gravação. */
export class NameTaken extends Error {}

export type ProfileEdit = Pick<Profile, 'name' | 'username' | 'bio' | 'photoUrl' | 'privateAccount'>;
/** O que só a própria pessoa vê. */
export type About = { sex: Sex | null; heightCm: number | null };

/** Perfil, @ e dados privados entram juntos ou não entram. */
export function saveProfile(uid: string, edit: ProfileEdit, about: Partial<About> = {}): Promise<void> {
  const { db } = firebase();
  const me = doc(db, 'users', uid);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return withTimeout(
    runTransaction(db, async (tx) => {
      const before = await tx.get(me);
      const old = text(before.data()?.username) || null;
      const { username } = edit;
      if (username && username !== old) {
        const held = await tx.get(nameDoc(username));
        if (held.exists() && held.data().uid !== uid) throw new NameTaken();
        if (!held.exists()) tx.set(nameDoc(username), { uid, at: serverTimestamp() });
      }
      if (old && old !== username) tx.delete(nameDoc(old));
      if (before.exists()) tx.update(me, { ...edit, timeZone });
      else tx.set(me, { ...edit, timeZone, defaultPostVisibility: null, counts: { activities: 0, followers: 0, following: 0 }, createdAt: serverTimestamp() });
      if (about.sex) tx.set(answers(uid), { sex: about.sex }, { merge: true });
      // Sem mexer em `updatedAt`: ele é o dia do primeiro peso.
      if (about.heightCm) tx.update(body(uid), { heightCm: about.heightCm });
    }),
  );
}

/** Guarda o @ escolhido no cadastro. Quem ainda não tem perfil ganha um, com o primeiro nome. */
export async function claimUsername(uid: string, username: string, first: string) {
  const saved = (await getDocFromServer(doc(firebase().db, 'users', uid))).data();
  await saveProfile(uid, {
    username,
    name: text(saved?.name) || first,
    bio: text(saved?.bio),
    photoUrl: text(saved?.photoUrl) || null,
    privateAccount: saved?.privateAccount === true,
  });
}

/** Gênero e altura, de onde só o dono lê. */
export function useAbout(uid: string | undefined): Remote<About> {
  const [sex, setSex] = useState<Loaded<Sex | null> | null>(null);
  const [height, setHeight] = useState<Loaded<number | null> | null>(null);
  useEffect(() => {
    if (!uid) return;
    const stops = [
      onSnapshot(answers(uid), (snap) => setSex({ uid, value: (text(snap.data()?.sex) || null) as Sex | null }), () => setSex({ uid, error: true })),
      onSnapshot(body(uid), (snap) => setHeight({ uid, value: num(snap.data()?.heightCm) }), () => setHeight({ uid, error: true })),
    ];
    return () => stops.forEach((stop) => stop());
  }, [uid]);
  const [a, b] = [remote(sex, uid), remote(height, uid)];
  if (a.status !== 'ready') return a;
  return b.status !== 'ready' ? b : { status: 'ready', value: { sex: a.value, heightCm: b.value } };
}
