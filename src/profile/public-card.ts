import { getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect, useRef } from 'react';

import { useFollowerCount, useFollows } from '@/feed/follows';
import { useMyProfile } from './data';
import { useDemo } from './demo';
import { cardDoc } from './edit';

const SETTLE_MS = 2000;

/** Mantém o cartão igual ao perfil. Em conta privada, ele só diz que ela é privada. */
export function useCardSync(uid: string | undefined) {
  const demo = useDemo();
  const found = useMyProfile(uid);
  const follows = useFollows(uid);
  const followers = useFollowerCount(demo ? undefined : uid);
  const sent = useRef('');
  const profile = found.status === 'ready' ? found.value : null;
  const following = follows ? [...follows.values()].filter((s) => s === 'accepted').length : null;
  const card =
    !uid || demo || !profile?.username || followers === null || following === null
      ? null
      : profile.privateAccount
        ? { uid, private: true }
        : { uid, private: false, name: profile.name, bio: profile.bio, photoUrl: profile.photoUrl, activities: profile.activityCount ?? 0, followers, following };
  const username = profile?.username ?? '';
  const key = card && JSON.stringify([username, card]);
  useEffect(() => {
    if (!key || sent.current === key) return;
    const timer = setTimeout(async () => {
      const [name, next] = JSON.parse(key) as [string, Record<string, unknown>];
      try {
        const old = (await getDoc(cardDoc(name))).data();
        if (!old || Object.keys(old).length !== Object.keys(next).length + 1 || Object.keys(next).some((k) => old[k] !== next[k])) await setDoc(cardDoc(name), { ...next, at: serverTimestamp() });
        sent.current = key;
      } catch {
        // Sem internet ou sem as regras novas: a próxima mudança ou abertura tenta de novo.
      }
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [key]);
}
