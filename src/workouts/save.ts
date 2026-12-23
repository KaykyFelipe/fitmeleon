import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';

import { firebase } from '@/lib/firebase';
import type { Activity } from '@/profile/types';
import { dayId, hasContent, MANUAL, newForm, type ManualModality, type WorkoutForm } from './form';

/** Sem internet, o Firestore espera para sempre: depois disso a tela avisa em vez de ficar girando. */
const TIMEOUT_MS = 10_000;

export function withTimeout(work: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('tempo esgotado')), TIMEOUT_MS);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

const activityDoc = (uid: string, id: string) => doc(firebase().db, 'users', uid, 'activities', id);

/** O id vem do rascunho: tentar de novo depois de uma falha grava por cima, sem duplicar. */
export function saveWorkout(uid: string, id: string, activity: Omit<Activity, 'id'>) {
  return withTimeout(
    setDoc(activityDoc(uid, id), { ...activity, source: 'manual', externalId: null, avgHeartRate: null, postId: null, createdAt: serverTimestamp() }),
  );
}

export const deleteWorkout = (uid: string, id: string) => withTimeout(deleteDoc(activityDoc(uid, id)));

const draftKey = (uid: string, modality: ManualModality) => `fitmeleon.treino.${uid}.${modality}`;
export const newId = () => `manual_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

async function readDraft(uid: string, modality: ManualModality): Promise<WorkoutForm | null> {
  try {
    const raw = await AsyncStorage.getItem(draftKey(uid, modality));
    if (!raw) return null;
    const now = new Date();
    const fresh = newForm(modality, newId(), now);
    const draft: WorkoutForm = { ...fresh, ...JSON.parse(raw), modality };
    // A tela só oferece os últimos sete dias.
    const oldest = dayId(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));
    return draft.day < oldest || draft.day > fresh.day ? { ...draft, day: fresh.day } : draft;
  } catch {
    return null;
  }
}

/** O registro começado e não salvo daquela modalidade, se houver. */
export const openDraft = readDraft;

/** Guarda um registro já preenchido, por cima do que houver. A tela de registro abre nele. */
export const putDraft = (uid: string, form: WorkoutForm) => AsyncStorage.setItem(draftKey(uid, form.modality), JSON.stringify(form));

/** Modalidades com um treino começado e não salvo. */
export async function openDrafts(uid: string): Promise<ManualModality[]> {
  const drafts = await Promise.all(MANUAL.map((m) => readDraft(uid, m)));
  return MANUAL.filter((_, i) => drafts[i] !== null);
}

/** Formulário com rascunho guardado no aparelho, para não perder o treino se o app fechar. */
export function useWorkoutDraft(uid: string | undefined, modality: ManualModality) {
  const [form, setForm] = useState<WorkoutForm | null>(null);
  // Duas mudanças antes de a tela redesenhar partiam do mesmo formulário, e a segunda apagava a primeira.
  const latest = useRef<WorkoutForm | null>(null);

  const show = (next: WorkoutForm) => {
    latest.current = next;
    setForm(next);
  };

  useEffect(() => {
    let alive = true;
    (uid ? readDraft(uid, modality) : Promise.resolve(null)).then((draft) => {
      if (!alive) return;
      latest.current = draft ?? newForm(modality, newId(), new Date());
      setForm(latest.current);
    });
    return () => {
      alive = false;
    };
  }, [modality, uid]);

  const store = (next: WorkoutForm) => {
    if (!uid) return;
    const key = draftKey(uid, modality);
    (hasContent(next) ? AsyncStorage.setItem(key, JSON.stringify(next)) : AsyncStorage.removeItem(key)).catch(() => {});
  };

  return {
    form,
    update: (patch: Partial<WorkoutForm>) => {
      if (!latest.current) return;
      const next = { ...latest.current, ...patch };
      show(next);
      store(next);
    },
    clear: async () => {
      if (uid) await AsyncStorage.removeItem(draftKey(uid, modality)).catch(() => {});
      show(newForm(modality, newId(), new Date()));
    },
  };
}
