import { doc, updateDoc } from 'firebase/firestore';
import { useEffect } from 'react';

import { firebase } from '@/lib/firebase';
import { useMyActivities, useMyProfile } from './data';
import { useDemo } from './demo';

/** Numa importação chegam muitos treinos de uma vez: só o total final é gravado. */
const SETTLE_MS = 1500;

/** Mantém no perfil público quantas atividades a pessoa tem. Só o número: as atividades continuam privadas. */
export function useActivityCountSync(uid: string | undefined) {
  const demo = useDemo();
  const activities = useMyActivities(uid);
  const profile = useMyProfile(uid);
  // O que veio de um app de saúde não conta: nada de lá aparece para os outros sozinho.
  const count = activities.status === 'ready' ? activities.value.filter((a) => !a.fromHealth).length : null;
  const shown = profile.status === 'ready' && profile.value ? profile.value.activityCount : undefined;
  useEffect(() => {
    if (!uid || demo || count === null || shown === undefined || shown === count) return;
    const timer = setTimeout(() => void updateDoc(doc(firebase().db, 'users', uid), { activityCount: count }).catch(() => {}), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [count, demo, shown, uid]);
}
