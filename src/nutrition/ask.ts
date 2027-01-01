import { deleteDoc, doc, onSnapshot, writeBatch, type DocumentData } from 'firebase/firestore';
import { doc as liteDoc, serverTimestamp, setDoc } from 'firebase/firestore/lite';

import { firebase } from '@/lib/firebase';
import { withTimeout } from '@/workouts/save';
import { newKey } from './diet';
import { permitOf } from './permit';

/**
 * Os pedidos à IA: um documento por pessoa, que o servidor responde em outro e apaga. O app nunca fala direto com a IA, e a chave fica só no
 * servidor. O pedido leva o registro da autorização (permit.ts), e a regra do banco confere se ela vale.
 */

export const monthNow = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export type Waiting<T> = { answer: Promise<T>; /** Desiste e apaga o pedido. */ stop: () => void };
/** Por que não houve resposta, antes de o servidor dizer alguma coisa. */
type Early = 'ocupada' | 'erro' | 'plano' | 'sem-rede' | 'longe';

/** O último pedido de cada tipo: o documento é um só por pessoa, e quem desistiu não pode apagar o que veio depois. */
const latest: Record<string, string> = {};

/**
 * Manda o pedido e espera. `body` prepara o que vai junto; `null` ali desiste com `broken`. `read` entende o que o servidor respondeu;
 * `undefined` ali é notícia do meio do caminho. `quiet`: depois de quanto tempo sem notícia nenhuma não há ninguém do outro lado.
 */
export function request<T>(
  uid: string, [asked, answered]: [string, string], patience: number,
  body: () => Promise<Record<string, unknown> | null>, read: (d: DocumentData) => T | undefined, broken: T, early: (why: Early) => T, quiet?: number,
): Waiting<T> {
  const { db, lite } = firebase();
  const [question, reply] = [doc(db, asked, uid), doc(db, answered, uid)];
  const id = newKey();
  latest[asked] = id;
  let end: (said: T) => void = () => {};
  const answer = new Promise<T>((resolve) => {
    let over = false;
    let heard = false;
    let listening = () => {};
    const timer = setTimeout(() => end(early('ocupada')), patience);
    let silence: ReturnType<typeof setTimeout> | undefined;
    end = (said) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      clearTimeout(silence);
      listening();
      resolve(said);
      clean();
    };
    // Lidos ou não, nem o pedido nem a resposta precisam ficar no banco.
    const clean = () => {
      const batch = writeBatch(db);
      batch.delete(question);
      batch.delete(reply);
      batch.commit().catch(() => deleteDoc(question).catch(() => {}));
    };
    const send = async () => {
      const more = await body().catch(() => null);
      if (!more) return end(broken);
      if (over) return;
      const consent = permitOf(uid);
      if (!consent) return end(early('erro'));
      listening = onSnapshot(reply, (snap) => {
        const d = snap.data();
        if (d?.id !== id) return;
        clearTimeout(silence);
        heard = true;
        const said = read(d);
        if (said !== undefined) end(said);
      }, () => end(early('erro')));
      const sent = setDoc(liteDoc(lite, asked, uid), { id, ...more, consent, at: serverTimestamp() });
      // Desistiu com o pedido no caminho: ele chega depois de ser apagado, e a IA responderia para ninguém.
      sent.then(() => over && latest[asked] === id && clean(), () => {});
      await withTimeout(sent);
      if (quiet && !over && !heard) silence = setTimeout(() => end(early('longe')), quiet);
    };
    send().catch((e) => end(early((e as { code?: string }).code === 'permission-denied' ? 'plano' : 'sem-rede')));
  });
  return { answer, stop: () => end(early('ocupada')) };
}
