import { doc, getDoc, getDocFromServer, onSnapshot, runTransaction, serverTimestamp, writeBatch, type DocumentData } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { firebase } from '@/lib/firebase';
import type { BirthDate, Goal, Level, Modality, Sex } from '@/onboarding/flow';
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
export type About = Answers & { heightCm: number | null };
/** Respostas do cadastro que dá para mudar depois. */
type Answers = { sex: Sex | null; birth: BirthDate | null; goal: Goal | null; level: Level | null; modalities: Modality[] };

/** Perfil e @ entram juntos ou não entram. */
export function saveProfile(uid: string, edit: ProfileEdit): Promise<void> {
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
    }),
  );
}

/** Grava as respostas mudadas em Meus dados. */
export async function saveAbout(uid: string, { heightCm, ...said }: Partial<About>) {
  // Mudou o objetivo: a meta de peso e o ritmo eram do antigo.
  const target = Boolean(said.goal) && (await getDoc(body(uid))).exists();
  const batch = writeBatch(firebase().db);
  if (Object.keys(said).length > 0) batch.set(answers(uid), said, { merge: true });
  // Sem mexer em `updatedAt`: ele é o dia do primeiro peso.
  if (heightCm || target) batch.update(body(uid), { ...(heightCm && { heightCm }), ...(target && { targetKg: null, paceKg: null }) });
  await withTimeout(batch.commit());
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

function toAnswers(d: DocumentData | undefined): Answers {
  const b = d?.birth;
  return {
    sex: (text(d?.sex) || null) as Sex | null,
    birth: num(b?.day) && num(b?.month) && num(b?.year) ? { day: b.day, month: b.month, year: b.year } : null,
    goal: (text(d?.goal) || null) as Goal | null,
    level: (text(d?.level) || null) as Level | null,
    modalities: Array.isArray(d?.modalities) ? d.modalities : [],
  };
}

/** Os dados pessoais, de onde só o dono lê. */
export function useAbout(uid: string | undefined): Remote<About> {
  const [said, setSaid] = useState<Loaded<Answers> | null>(null);
  const [height, setHeight] = useState<Loaded<number | null> | null>(null);
  useEffect(() => {
    if (!uid) return;
    const stops = [
      onSnapshot(answers(uid), (snap) => setSaid({ uid, value: toAnswers(snap.data()) }), () => setSaid({ uid, error: true })),
      onSnapshot(body(uid), (snap) => setHeight({ uid, value: num(snap.data()?.heightCm) }), () => setHeight({ uid, error: true })),
    ];
    return () => stops.forEach((stop) => stop());
  }, [uid]);
  const [a, b] = [remote(said, uid), remote(height, uid)];
  if (a.status !== 'ready') return a;
  return b.status !== 'ready' ? b : { status: 'ready', value: { ...a.value, heightCm: b.value } };
}
