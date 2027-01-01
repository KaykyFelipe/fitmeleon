import { collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type DocumentData } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { LEGAL_VERSION } from '@/legal/documents';
import { firebase } from '@/lib/firebase';
import { withTimeout } from '@/workouts/save';
import { newKey } from './diet';

/**
 * Os pedidos à IA: um documento por pessoa, que o servidor responde em outro e apaga. O app nunca fala direto com a IA, e a chave fica só no
 * servidor. Aqui também fica a autorização da foto do prato. A dieta
 * não pede outra: vale o aceite da Política de Privacidade.
 */

export const monthNow = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const purpose = 'foto_ia';
const consents = (uid: string) => collection(firebase().db, 'users', uid, 'consents');

/** As autorizações que valem. Vazio: nunca deu, ou já retirou. `undefined`: lendo. */
export function useGrants(uid: string | undefined): string[] | undefined {
  const [found, setFound] = useState<{ uid: string; ids: string[] } | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      query(consents(uid), where('purpose', '==', purpose)),
      (s) => setFound({ uid, ids: s.docs.filter((d) => d.data().withdrawnAt === null).map((d) => d.id) }),
      () => setFound({ uid, ids: [] }),
    );
  }, [uid]);
  return found && found.uid === uid ? found.ids : undefined;
}

/** A pessoa autoriza uma vez, antes do primeiro pedido. */
export async function grant(uid: string): Promise<string> {
  const record = doc(consents(uid));
  await withTimeout(setDoc(record, { purpose, textVersion: LEGAL_VERSION, grantedAt: serverTimestamp(), withdrawnAt: null }));
  return record.id;
}
export const withdraw = (uid: string, ids: string[]) => withTimeout(Promise.all(ids.map((id) => updateDoc(doc(consents(uid), id), { withdrawnAt: serverTimestamp() }))).then(() => {}));

export type Waiting<T> = { answer: Promise<T>; /** Desiste e apaga o pedido. */ stop: () => void };
/** Por que não houve resposta, antes de o servidor dizer alguma coisa. */
type Early = 'ocupada' | 'erro' | 'plano' | 'sem-rede';

/**
 * Manda o pedido e espera. `body` prepara o que vai junto; `null` ali desiste com `broken`. `read` entende o que o servidor respondeu.
 */
export function request<T>(
  uid: string, [asked, answered]: [string, string], patience: number,
  body: () => Promise<Record<string, unknown> | null>, read: (d: DocumentData) => T, broken: T, early: (why: Early) => T,
): Waiting<T> {
  const { db } = firebase();
  const [question, reply] = [doc(db, asked, uid), doc(db, answered, uid)];
  const id = newKey();
  let end: (said: T) => void = () => {};
  const answer = new Promise<T>((resolve) => {
    let over = false;
    let listening = () => {};
    const timer = setTimeout(() => end(early('ocupada')), patience);
    end = (said) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      listening();
      resolve(said);
      // Lidos ou não, nem o pedido nem a resposta precisam ficar no banco.
      const batch = writeBatch(db);
      batch.delete(question);
      batch.delete(reply);
      batch.commit().catch(() => deleteDoc(question).catch(() => {}));
    };
    const send = async () => {
      const more = await body().catch(() => null);
      if (!more) return end(broken);
      if (over) return;
      listening = onSnapshot(reply, (snap) => {
        const d = snap.data();
        if (d?.id === id) end(read(d));
      }, () => end(early('erro')));
      await withTimeout(setDoc(question, { id, ...more, at: serverTimestamp() }));
    };
    send().catch((e) => end(early((e as { code?: string }).code === 'permission-denied' ? 'plano' : 'sem-rede')));
  });
  return { answer, stop: () => end(early('ocupada')) };
}
