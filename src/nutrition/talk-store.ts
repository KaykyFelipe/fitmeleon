import { doc, onSnapshot } from 'firebase/firestore';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { POLICY_RECORD } from '@/lib/consent';
import { firebase } from '@/lib/firebase';
import { num } from '@/profile/data';
import { isDemo, useDemo } from '@/profile/demo';
import { usePlan, type Plan } from '@/profile/plan';
import { monthNow, request, type Waiting } from './ask';
import { answerOf, failOf, type DietFail } from './talk';

/** O pedido da dieta vai em `dietAsks/{uid}`, e a resposta volta em `dietAnswers/{uid}`. O caminho está em ask.ts. */

/** Depois disso, a tela desiste e apaga o pedido. O servidor pode perguntar duas vezes. */
const PATIENCE_MS = 170_000;
/** Os mesmos números de fábrica do servidor. Ele diz os de verdade na primeira dieta. */
const [DIETS, CHANGES_EACH] = [4, 5];

export type Pass = { plan: Plan; /** Dietas novas e mudanças que restam no mês. */ diets: number; changes: number; };
const DEMO: Pass = { plan: 'plus', diets: 3, changes: 18 };

/** `undefined`: lendo. `null`: sem plano, ou com ele vencido. */
export function usePass(uid: string | undefined): Pass | null | undefined {
  const demo = useDemo();
  const plan = usePlan(uid);
  const [found, setFound] = useState<{ uid: string; use: { month: string; used: number; changed: number; limit: number } | null } | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(doc(firebase().db, 'dietUse', uid), (s) => {
      const d = s.data();
      setFound({ uid, use: d ? { month: String(d.month), used: num(d.used) ?? 0, changed: num(d.changed) ?? 0, limit: num(d.limit) ?? 0 } : null });
    }, () => setFound({ uid, use: null }));
  }, [uid]);
  if (!plan) return plan;
  if (demo) return DEMO;
  if (found?.uid !== uid) return undefined;
  const now = found!.use?.month === monthNow() ? found!.use : { used: 0, changed: 0, limit: plan === 'owner' ? 100 : DIETS };
  return { plan, diets: Math.max(0, now.limit - now.used), changes: Math.max(0, now.limit * CHANGES_EACH - now.changed) };
}

export type Said = NonNullable<ReturnType<typeof answerOf>>;
/** Manda a conversa e espera o Leon. No modo de exemplo, `demo` faz o papel do servidor. */
export function askLeon(uid: string | undefined, { plan }: Pass, order: string, demo: () => Said): Waiting<Said | DietFail> {
  if (isDemo() || !uid) return { answer: new Promise((done) => setTimeout(() => done(demo()), 6500)), stop: () => {} };
  const change = (JSON.parse(order) as { mode: string }).mode === 'mudar';
  return request<Said | DietFail>(uid, ['dietAsks', 'dietAnswers'], PATIENCE_MS, async () => ({ order, plan, consent: POLICY_RECORD }), (d) => (d.fail ? failOf(String(d.fail), change) : (answerOf(d.answer) ?? 'erro')), 'erro', (why) => why);
}

// ---------- A entrega ----------

/** Logo depois de montar, a aba Dieta mostra as pastas chegando e o Leon diz o que fez. */
let party: { key: number; note: string } | null = null;
const guests = new Set<() => void>();
const tell = (next: typeof party) => {
  party = next;
  guests.forEach((g) => g());
};
const PARTY_MS = 5000;
export function celebrate(note: string) {
  const key = Date.now();
  tell({ key, note: note || 'prontinho! do seu jeito' });
  setTimeout(() => party?.key === key && tell({ key, note: 'quer mudar? toca em mim!' }), PARTY_MS);
  setTimeout(() => party?.key === key && tell({ key, note: '' }), PARTY_MS * 2);
}
export const useParty = () => useSyncExternalStore((on) => {
  guests.add(on);
  return () => void guests.delete(on);
}, () => party);
