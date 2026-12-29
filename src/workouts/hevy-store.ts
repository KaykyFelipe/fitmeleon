import { collection, doc, documentId, getDocs, query, serverTimestamp, where, writeBatch } from 'firebase/firestore';
import { useCallback, useEffect, useState } from 'react';

import { firebase } from '@/lib/firebase';
import { useDemo } from '@/profile/demo';
import type { Activity } from '@/profile/types';
import { HEVY } from './hevy';
import { withTimeout } from './save';

/** Quantos treinos vão por vez: um lote grande demais não sobe em internet fraca. */
const LOT = 100;

const activities = (uid: string) => collection(firebase().db, 'users', uid, 'activities');

const lots = <T,>(list: T[]): T[][] => Array.from({ length: Math.ceil(list.length / LOT) }, (_, i) => list.slice(i * LOT, (i + 1) * LOT));

/** Direto do banco, e não da lista do app, que só traz os treinos mais recentes. */
async function readIds(uid: string): Promise<string[]> {
  const found = await getDocs(query(activities(uid), where(documentId(), '>=', HEVY), where(documentId(), '<', `${HEVY}~`)));
  return found.docs.map((d) => d.id);
}

/** Os treinos que vieram do Hevy. Importar e apagar podem parar no meio: repetir continua de onde parou, sem duplicar. */
export function useHevy(account: string | undefined) {
  const demo = useDemo();
  // A conta de exemplo não tem código de usuário, e nada dela é gravado.
  const uid = demo ? 'exemplo' : account;
  const [state, setState] = useState<{ uid: string; ids: Set<string> } | null>(null);
  const read = useCallback(async () => {
    if (!uid) return;
    const ids = demo ? [] : await readIds(uid);
    setState({ uid, ids: new Set(ids) });
  }, [demo, uid]);
  useEffect(() => {
    let alive = true;
    if (uid && !demo) readIds(uid).then((ids) => alive && setState({ uid, ids: new Set(ids) }), () => {});
    return () => {
      alive = false;
    };
  }, [demo, uid]);

  const ids = state && state.uid === uid ? state.ids : null;
  const run = async (list: string[], change: (lot: string[], batch: ReturnType<typeof writeBatch>) => void, after: (lot: string[], ids: Set<string>) => void, onStep: (done: number) => void) => {
    if (!uid) return;
    let done = 0;
    for (const lot of lots(list)) {
      if (!demo) {
        const batch = writeBatch(firebase().db);
        change(lot, batch);
        await withTimeout(batch.commit());
      }
      done += lot.length;
      onStep(done);
      setState((s) => {
        const next = new Set(s?.uid === uid ? s.ids : []);
        after(lot, next);
        return { uid, ids: next };
      });
    }
  };

  return {
    /** `null` enquanto não se sabe. */
    ids: demo ? (ids ?? new Set<string>()) : ids,
    read,
    save: (list: Activity[], onStep: (done: number) => void) => {
      const byId = new Map(list.map(({ id, ...a }) => [id, a]));
      return run(
        [...byId.keys()],
        (lot, batch) => {
          for (const id of lot)
            batch.set(doc(activities(uid!), id), {
              ...byId.get(id), source: 'hevy', externalId: id.slice(HEVY.length), avgHeartRate: null, postId: null, createdAt: serverTimestamp(),
            });
        },
        (lot, set) => lot.forEach((id) => set.add(id)),
        onStep,
      );
    },
    wipe: () =>
      run(
        [...(ids ?? [])],
        (lot, batch) => lot.forEach((id) => batch.delete(doc(activities(uid!), id))),
        (lot, set) => lot.forEach((id) => set.delete(id)),
        () => {},
      ),
  };
}
