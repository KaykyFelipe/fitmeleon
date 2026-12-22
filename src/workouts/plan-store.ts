import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, type DocumentData } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';

import { firebase } from '@/lib/firebase';
import { list, num, remote, text, type Loaded, type Remote } from '@/profile/data';
import { DEMO_PLANS, useDemo } from '@/profile/demo';
import { byLetter, type Plan, type PlanExercise } from './plans';
import { newId, withTimeout } from './save';

/** Ficha sem letra ou sem exercício não pode derrubar a tela: ela fica de fora. */
function toPlan(id: string, d: DocumentData): Plan | null {
  const exercises = list(d.exercises)
    .map((e) => ({ name: text(e.name), sets: num(e.sets) ?? 3, reps: num(e.reps) ?? 10 }))
    .filter((e) => e.name);
  return text(d.letter) && exercises.length > 0 ? { id, letter: text(d.letter), name: text(d.name) || `Ficha ${text(d.letter)}`, exercises } : null;
}

const plans = (uid: string) => collection(firebase().db, 'users', uid, 'plans');

/** Fichas da pessoa, em ordem de letra. */
export function useMyPlans(uid: string | undefined): Remote<Plan[]> {
  const demo = useDemo();
  const [state, setState] = useState<Loaded<Plan[]> | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      plans(uid),
      { includeMetadataChanges: true },
      (snap) => {
        // Sem internet, "nenhuma ficha" pode ser só falta de cópia no aparelho.
        if (snap.empty && snap.metadata.fromCache) setState({ uid, error: true });
        else setState({ uid, value: byLetter(snap.docs.map((d) => toPlan(d.id, d.data())).filter((p) => p !== null)) });
      },
      () => setState({ uid, error: true }),
    );
  }, [uid]);
  return demo ? { status: 'ready', value: DEMO_PLANS } : remote(state, uid);
}

/** O id de uma ficha nova vem do rascunho: tentar de novo depois de uma falha não cria outra. */
export const savePlan = (uid: string, { id, ...plan }: Plan, isNew: boolean) =>
  withTimeout(
    setDoc(doc(plans(uid), id), { ...plan, modality: 'gym', updatedAt: serverTimestamp(), ...(isNew && { createdAt: serverTimestamp() }) }, { merge: true }),
  );

/** Os treinos feitos com a ficha continuam no histórico. */
export const deletePlan = (uid: string, id: string) => withTimeout(deleteDoc(doc(plans(uid), id)));

export type PlanDraft = { id: string; name: string; exercises: PlanExercise[] };

/** Rascunho da ficha neste aparelho: sair da tela no meio não perde o que a pessoa montou. `slot` é o id da ficha ou "nova". */
export function usePlanDraft(uid: string | undefined, slot: string) {
  const [state, setState] = useState<{ slot: string; draft: PlanDraft | null } | null>(null);
  const latest = useRef<PlanDraft | null>(null);
  const key = `fitmeleon.ficha.${uid}.${slot}`;

  useEffect(() => {
    let alive = true;
    const show = (draft: PlanDraft | null) => {
      if (!alive) return;
      latest.current = draft;
      setState({ slot, draft });
    };
    if (!uid) return;
    AsyncStorage.getItem(key)
      .then((raw) => {
        const saved = raw ? (JSON.parse(raw) as PlanDraft) : null;
        show(saved && typeof saved.id === 'string' && Array.isArray(saved.exercises) ? { ...saved, name: String(saved.name ?? '') } : null);
      })
      .catch(() => show(null));
    return () => {
      alive = false;
    };
  }, [key, slot, uid]);

  return {
    ready: state?.slot === slot,
    draft: state?.slot === slot ? state.draft : null,
    /** `base` é de onde partir quando ainda não há rascunho: a ficha salva ou uma vazia. */
    update: (change: (d: PlanDraft) => PlanDraft, base: Omit<PlanDraft, 'id'> & { id?: string }) => {
      const next = change(latest.current ?? { ...base, id: base.id ?? newId() });
      latest.current = next;
      setState({ slot, draft: next });
      AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
    },
    clear: async () => {
      latest.current = null;
      setState({ slot, draft: null });
      await AsyncStorage.removeItem(key).catch(() => {});
    },
  };
}
