import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { firebase } from '@/lib/firebase';
import { useDemo } from '@/profile/demo';
import { withTimeout } from '@/workouts/save';

/**
 * Antes de o app montar uma dieta, a pessoa diz se está grávida ou amamentando, ou se tem doença ou transtorno alimentar. Com um sim, ele não monta,
 * e nada fica guardado. Só o "nenhuma destas" é guardado, com a data: a pergunta volta depois de um tempo, porque a resposta pode mudar.
 */
const LASTS_MS = 180 * 24 * 60 * 60 * 1000;
const answers = (uid: string) => doc(firebase().db, 'users', uid, 'private', 'onboarding');

/** `undefined`: lendo. `false`: falta perguntar. */
export function useCare(uid: string | undefined): { clear: boolean | undefined; say: () => void } {
  const demo = useDemo();
  const [saved, setSaved] = useState<{ uid: string; at: number } | null>(null);
  const [now] = useState(() => Date.now());
  /** Vale já, mesmo que a internet demore. */
  const [said, setSaid] = useState(false);
  useEffect(() => {
    if (!uid || demo) return;
    return onSnapshot(
      answers(uid),
      (snap) => setSaved({ uid, at: Number(snap.data({ serverTimestamps: 'estimate' })?.dietClearAt?.toMillis?.() ?? 0) }),
      () => setSaved({ uid, at: 0 }),
    );
  }, [demo, uid]);
  return {
    clear: said || (demo || !uid ? false : saved?.uid === uid ? now - saved.at < LASTS_MS : undefined),
    say: () => {
      setSaid(true);
      if (uid && !demo) withTimeout(setDoc(answers(uid), { dietClearAt: serverTimestamp() }, { merge: true })).catch(() => {});
    },
  };
}
