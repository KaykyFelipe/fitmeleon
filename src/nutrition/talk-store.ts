import { doc, onSnapshot } from 'firebase/firestore';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { firebase } from '@/lib/firebase';
import { num } from '@/profile/data';
import { isDemo, useDemo } from '@/profile/demo';
import { usePlan, type Plan } from '@/profile/plan';
import { monthNow, request, type Waiting } from './ask';
import { answerOf, failOf, partsOf, type DietFail, type Part } from './talk';

/** O pedido da dieta vai em `dietAsks/{uid}`, e a resposta volta em `dietAnswers/{uid}`. O caminho está em ask.ts. */

/** Depois disso, a tela desiste e apaga o pedido. O servidor pode perguntar duas vezes. */
const PATIENCE_MS = 170_000;
/** O servidor avisa na hora que recebeu. Sem esse aviso, ele está fora do ar. */
const QUIET_MS = 20_000;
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
/** Manda a conversa e espera o Leon. `onParts` recebe as refeições que já ficaram prontas. No modo de exemplo, `demo` faz o papel do servidor. */
export function askLeon(uid: string | undefined, { plan }: Pass, order: string, demo: () => Said, onParts: (parts: Part[]) => void): Waiting<Said | DietFail> {
  if (isDemo() || !uid) {
    const said = demo();
    const parts = said.meals.map((m): Part => ({ meal: m.meal, kind: m.kind, foods: (m.options[0] ?? []).map((x) => x.food) }));
    // Como a IA de verdade: pensa bastante antes da primeira refeição, e as outras vêm em seguida.
    const at = (i: number) => 10_000 + 1200 * i;
    const timers = parts.map((_, i) => setTimeout(() => onParts(parts.slice(0, i + 1)), at(i)));
    return { answer: new Promise((done) => timers.push(setTimeout(() => done(said), at(parts.length)))), stop: () => timers.forEach(clearTimeout) };
  }
  const change = (JSON.parse(order) as { mode: string }).mode === 'mudar';
  return request<Said | DietFail>(uid, ['dietAsks', 'dietAnswers'], PATIENCE_MS, async () => ({ order, plan }), (d) => {
    if (d.fail) return failOf(String(d.fail), change);
    // Sem nada dentro, o servidor só avisou que recebeu.
    if (!d.answer) return undefined;
    const parts = partsOf(d.answer);
    if (!parts) return answerOf(d.answer) ?? 'erro';
    onParts(parts);
  }, 'erro', (why) => why, QUIET_MS);
}

// ---------- A entrega ----------

/** Logo depois de montar, o Leon diz na aba Dieta o que fez. `landed`: as pastas já pularam para a pilha, e não entram de novo. */
let party: { key: number; note: string; landed: boolean } | null = null;
const guests = new Set<() => void>();
const tell = (next: typeof party) => {
  party = next;
  guests.forEach((g) => g());
};
const PARTY_MS = 5000;
export function celebrate(note: string, landed: boolean) {
  const key = Date.now();
  tell({ key, note: note || 'prontinho! do seu jeito', landed });
  setTimeout(() => party?.key === key && tell({ key, note: 'quer mudar? toca em mim!', landed }), PARTY_MS);
  setTimeout(() => party?.key === key && tell({ key, note: '', landed }), PARTY_MS * 2);
}
export const useParty = () => useSyncExternalStore((on) => {
  guests.add(on);
  return () => void guests.delete(on);
}, () => party);
