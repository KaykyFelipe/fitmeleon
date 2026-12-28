import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, deleteDoc, doc, getDocs, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch, type DocumentData } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';

import { firebase } from '@/lib/firebase';
import { list, num, remote, text, type Loaded, type Remote } from '@/profile/data';
import { DEMO_PLANS, useDemo } from '@/profile/demo';
import { WOD_FORMATS, type Activity } from '@/profile/types';
import type { WorkoutModality } from '@/theme';
import { start } from './live';
import { openLiveSession, putLiveSession } from './live-store';
import { clampMinutes } from './cardio';
import { MAX_DROPS } from './combos';
import { asPlan, byLetter, freeLetter, MAX_PLAN_EXERCISES, MAX_PLAN_NAME, ofSport, planForm, planSession, type Plan, type PlanExercise } from './plans';
import { newId, openDraft, putDraft, withTimeout } from './save';
import { WORKOUT_TYPES } from './sports';

/** Exercícios de uma ficha ou de um post. O que não serve fica de fora. */
export const toExercises = (v: unknown): PlanExercise[] =>
  list(v)
    .map((e): PlanExercise => {
      const meters = num(e.meters);
      const minutes = num(e.minutes);
      const drops = Array.isArray(e.drops) ? e.drops.map((n) => Math.min(MAX_DROPS, Math.max(0, num(n) ?? 0))) : [];
      return {
        name: text(e.name), sets: num(e.sets) ?? 1, reps: num(e.reps) ?? 0, ...(meters !== null && { meters }), ...(minutes !== null && { minutes: clampMinutes(minutes) }), ...(e.joined === true && { joined: true }),
        ...(drops.some((n) => n > 0) && { drops }),
      };
    })
    .filter((e) => e.name);

/** Ficha sem lugar ou sem exercício não pode derrubar a tela: ela fica de fora. As antigas não diziam o tipo: são de musculação. */
function toPlan(id: string, d: DocumentData): Plan | null {
  const exercises = toExercises(d.exercises);
  if (!text(d.letter) || exercises.length === 0) return null;
  return {
    id,
    modality: WORKOUT_TYPES.find((s) => s === d.modality) ?? 'gym',
    letter: text(d.letter),
    name: text(d.name) || `Ficha ${text(d.letter)}`,
    exercises,
    format: WOD_FORMATS.find((f) => f === d.format) ?? null,
    rounds: num(d.rounds),
    ...(num(d.orderedAt) !== null && { orderedAt: num(d.orderedAt)! }),
  };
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
    setDoc(doc(plans(uid), id), { ...plan, updatedAt: serverTimestamp(), ...(isNew && { createdAt: serverTimestamp() }) }, { merge: true }),
  );

/** Só o nome. O tipo vai junto porque as fichas antigas não o diziam, e o banco exige. */
export const renamePlan = (uid: string, plan: Plan, name: string) =>
  withTimeout(updateDoc(doc(plans(uid), plan.id), { name: name.trim().slice(0, MAX_PLAN_NAME), modality: plan.modality, updatedAt: serverTimestamp() }));

/** Guarda a pilha arrumada, todas de uma vez: `list` já vem na ordem nova. */
export function savePlanOrder(uid: string, list: Plan[]) {
  const batch = writeBatch(firebase().db);
  for (const p of list) batch.update(doc(plans(uid), p.id), { letter: p.letter, orderedAt: p.orderedAt, modality: p.modality, name: p.name });
  return withTimeout(batch.commit());
}

/** Outra ficha igual, no primeiro lugar livre. `false` quando já não cabe. */
export async function duplicatePlan(uid: string, plan: Plan, others: Plan[]): Promise<boolean> {
  const letter = freeLetter(others);
  if (!letter) return false;
  await savePlan(uid, { ...plan, id: newId(), letter, name: `${plan.name.slice(0, MAX_PLAN_NAME - 8)} (cópia)` }, true);
  return true;
}

/** Vira ficha de Musculação o treino visto no post de alguém, sem as cargas. `false` quando já não cabe outra. */
export async function copyToPlan(uid: string, name: string, exercises: PlanExercise[]): Promise<boolean> {
  const mine = (await getDocs(plans(uid))).docs.map((d) => toPlan(d.id, d.data())).filter((p) => p !== null);
  const letter = freeLetter(ofSport(mine, 'gym'));
  if (!letter) return false;
  const copy = { name: name.trim().slice(0, MAX_PLAN_NAME) || 'Treino copiado', exercises: asPlan(exercises).slice(0, MAX_PLAN_EXERCISES) };
  await savePlan(uid, { id: newId(), modality: 'gym', letter, format: null, rounds: null, ...copy }, true);
  return true;
}

/** Os treinos feitos com a ficha continuam no histórico. */
export const deletePlan = (uid: string, id: string) => withTimeout(deleteDoc(doc(plans(uid), id)));

/** Treino começado e não salvo que ocupa o lugar de um novo. `planId` diz de qual ficha ele é. */
export async function openWorkout(uid: string, modality: WorkoutModality): Promise<{ planId: string | null } | null> {
  if (modality === 'run') return null;
  // Lista montada e nunca começada pode dar lugar à ficha; treino com o relógio andando, só se a pessoa confirmar.
  const live = modality === 'gym' ? await openLiveSession(uid) : null;
  if (modality === 'gym') return live && live.startedAt !== null ? live : null;
  return openDraft(uid, modality);
}

/** Monta o treino pela ficha, por cima do que houver, e devolve a tela em que ele continua. Na musculação, já liga o relógio. */
export async function beginPlan(uid: string, plan: Plan, history: Activity[]) {
  if (plan.modality === 'gym') await putLiveSession(uid, start(planSession(plan, newId(), history), Date.now()));
  else await putDraft(uid, planForm(plan, newId(), new Date()));
  return workoutScreen(plan.modality);
}

/** Onde se faz ou se registra um treino daquele tipo. */
export const workoutScreen = (modality: WorkoutModality) =>
  modality === 'gym' ? ('/treino-ao-vivo' as const) : ({ pathname: '/registrar-treino', params: { tipo: modality } } as const);

export type PlanDraft = Pick<Plan, 'id' | 'name' | 'exercises' | 'format' | 'rounds'>;

/** Rascunho da ficha neste aparelho: sair da tela no meio não perde o que a pessoa montou. `slot` é o id da ficha ou "nova", com o tipo. */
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
        show(
          saved && typeof saved.id === 'string' && Array.isArray(saved.exercises)
            ? { ...saved, name: String(saved.name ?? ''), format: saved.format ?? null, rounds: saved.rounds ?? null }
            : null,
        );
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
