import { collection, doc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import { useCallback, useSyncExternalStore } from 'react';

import { grantOf } from '@/lib/consent';
import { firebase } from '@/lib/firebase';
import { isDemo, useDemo } from '@/profile/demo';
import { withTimeout } from '@/workouts/save';

/**
 * A autorização para mandar dados a um provedor de inteligência artificial: pedida uma vez, antes do primeiro envio, e retirada em Configurações.
 * Fica em users/{uid}/consents, e a regra do banco recusa um pedido à IA sem ela. Cada vez que a pessoa autoriza de novo nasce outro registro.
 */
const consents = (uid: string) => collection(firebase().db, 'users', uid, 'consents');

/** O registro que vale agora. `undefined`: ainda não se sabe. `null`: não autorizou, ou retirou. */
type Permit = string | null | undefined;
let known: { uid: string; id: Permit; stop: () => void } | null = null;
/** No modo de exemplo, só na memória. */
let sample: Permit = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

function watch(uid: string) {
  if (known?.uid === uid) return;
  known?.stop();
  const mine: NonNullable<typeof known> = { uid, id: undefined, stop: () => {} };
  known = mine;
  mine.stop = onSnapshot(
    query(consents(uid), where('purpose', '==', 'ia')),
    { includeMetadataChanges: true },
    (snap) => {
      const valid = snap.docs.find((d) => d.data().withdrawnAt === null)?.id ?? null;
      // Sem internet, "não existe" pode ser só falta de cópia no aparelho.
      if (!valid && snap.metadata.fromCache && mine.id === undefined) return;
      mine.id = valid;
      tell();
    },
    () => {
      if (known === mine) known = null;
    },
  );
}

export function usePermit(uid: string | undefined): Permit {
  const demo = useDemo();
  const listen = useCallback(
    (l: () => void) => {
      listeners.add(l);
      if (uid && !demo) watch(uid);
      return () => void listeners.delete(l);
    },
    [demo, uid],
  );
  return useSyncExternalStore(listen, () => (demo || !uid ? sample : permitOf(uid)), () => undefined);
}

/** O registro que vai junto de cada pedido à IA. */
export const permitOf = (uid: string): Permit => (known?.uid === uid ? known.id : undefined);

/** Termina quando o banco confirma: o pedido que vem em seguida já precisa encontrar o registro lá. */
export async function grantAi(uid: string | undefined): Promise<void> {
  if (isDemo() || !uid) {
    sample = 'exemplo';
    return tell();
  }
  const record = doc(consents(uid));
  await withTimeout(setDoc(record, grantOf('ia')));
  if (known?.uid === uid) known.id = record.id;
  tell();
}

export async function withdrawAi(uid: string): Promise<void> {
  if (isDemo()) {
    sample = null;
    return tell();
  }
  const id = permitOf(uid);
  if (id) await withTimeout(updateDoc(doc(consents(uid), id), { withdrawnAt: serverTimestamp() }));
}
