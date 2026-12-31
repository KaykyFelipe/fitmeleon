import { doc, onSnapshot, type DocumentSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { firebase } from '@/lib/firebase';
import { useDemo, useDemoFree } from './demo';

/** Quem tem a IA: o Leon na dieta, as dicas, a dieta pronta e a foto do prato. Os donos têm tudo. */
export type Plan = 'plus' | 'pro' | 'owner';

type Found = { uid: string; owner?: boolean; plan?: Plan | null };

/** `undefined`: ainda não dá para saber. `null`: plano grátis, ou o outro venceu. */
export function usePlan(uid: string | undefined): Plan | null | undefined {
  const demo = useDemo();
  const free = useDemoFree();
  const [found, setFound] = useState<Found>({ uid: '' });
  useEffect(() => {
    if (!uid) return;
    const { db } = firebase();
    const put = (more: Partial<Found>) => setFound((f) => (f.uid === uid ? { ...f, ...more } : { uid, ...more }));
    // Sem internet, "não existe" pode ser só falta de cópia no aparelho: espera a resposta de verdade.
    const unsure = (s: DocumentSnapshot) => !s.exists() && s.metadata.fromCache;
    const live = { includeMetadataChanges: true };
    const stops = [
      onSnapshot(doc(db, 'owners', uid), live, (s) => !unsure(s) && put({ owner: s.exists() }), () => put({ owner: false })),
      onSnapshot(doc(db, 'subscriptions', uid), live, (s) => {
        if (unsure(s)) return;
        const d = s.data();
        const on = d && (d.plan === 'plus' || d.plan === 'pro') && (d.until === null || d.until?.toMillis?.() > Date.now());
        put({ plan: on ? d.plan : null });
      }, () => put({ plan: null })),
    ];
    return () => stops.forEach((stop) => stop());
  }, [uid]);
  if (demo) return free ? null : 'plus';
  if (!uid) return null;
  const { owner, plan } = found.uid === uid ? found : ({} as Partial<Found>);
  if (owner) return 'owner';
  return owner === undefined || plan === undefined ? (plan ?? undefined) : plan;
}
