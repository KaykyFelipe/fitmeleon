import { collection, deleteDoc, doc, getDocsFromServer, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, writeBatch, type DocumentData } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';

import { LEGAL_VERSION } from '@/legal/documents';
import { firebase } from '@/lib/firebase';
import { dayId } from '@/workouts/form';
import { withTimeout } from '@/workouts/save';
import { withdrawal } from './body-data';
import { num, remote, type Loaded, type Remote } from './data';
import { demoWeights, useDemo } from './demo';
import { mergeStart, type Weight, type WeightLog, type WeightUnit } from './weight';

/**
 * Peso é dado sensível: fica em users/{uid}/weights, que só o dono da conta lê, e nunca vai para o perfil nem para posts.
 * O documento private/body só existe com a autorização `dados_corpo`; sem ele, não se pergunta nem se guarda peso.
 */
const weights = (uid: string) => collection(firebase().db, 'users', uid, 'weights');
const body = (uid: string) => doc(firebase().db, 'users', uid, 'private', 'body');

type Body = { unit: WeightUnit; start: Weight | null };

function toBody(d: DocumentData): Body {
  const at = d.updatedAt?.toDate?.() as Date | undefined;
  const weightKg = num(d.weightKg);
  return { unit: d.weightUnit === 'lb' ? 'lb' : 'kg', start: at && weightKg ? { day: dayId(at), weightKg, start: true } : null };
}

/** `null` quando a pessoa ainda não autorizou os dados do corpo. */
export function useMyWeights(uid: string | undefined): Remote<WeightLog | null> {
  const demo = useDemo();
  const example = useMemo(() => (demo ? demoWeights(new Date()) : []), [demo]);
  const [mine, setMine] = useState<Loaded<Body | null> | null>(null);
  const [list, setList] = useState<Loaded<Weight[]> | null>(null);

  useEffect(() => {
    if (!uid) return;
    // Sem internet, "não existe" pode ser só falta de cópia no aparelho.
    const stopBody = onSnapshot(
      body(uid),
      { includeMetadataChanges: true },
      (snap) => {
        if (!snap.exists() && snap.metadata.fromCache) setMine({ uid, error: true });
        else setMine({ uid, value: snap.exists() ? toBody(snap.data()) : null });
      },
      () => setMine({ uid, error: true }),
    );
    const stopList = onSnapshot(
      weights(uid),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.empty && snap.metadata.fromCache) setList({ uid, error: true });
        else setList({ uid, value: snap.docs.flatMap((d) => (num(d.data().weightKg) ? [{ day: d.id, weightKg: d.data().weightKg as number }] : [])) });
      },
      () => setList({ uid, error: true }),
    );
    return () => {
      stopBody();
      stopList();
    };
  }, [uid]);

  if (demo) return { status: 'ready', value: { entries: example, unit: 'kg' } };
  const [a, b] = [remote(mine, uid), remote(list, uid)];
  if (a.status === 'error' || b.status === 'error') return { status: 'error' };
  if (a.status === 'loading' || b.status === 'loading') return { status: 'loading' };
  return { status: 'ready', value: a.value && { unit: a.value.unit, entries: mergeStart(b.value, a.value.start) } };
}

/** Quem pulou os dados do corpo no começo autoriza aqui. O consentimento e o documento vão juntos, ou nenhum vai. */
export function allowBodyData(uid: string) {
  const { db } = firebase();
  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'users', uid, 'consents')), {
    purpose: 'dados_corpo',
    textVersion: LEGAL_VERSION,
    grantedAt: serverTimestamp(),
    withdrawnAt: null,
  });
  batch.set(body(uid), { weightUnit: 'kg', updatedAt: serverTimestamp() });
  return withTimeout(batch.commit());
}

/** A pessoa autorizou os dados do corpo, no cadastro ou em Registrar peso, e não retirou? */
export function useBodyAllowed(uid: string | undefined): Remote<boolean> {
  const [state, setState] = useState<Loaded<boolean> | null>(null);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      body(uid),
      { includeMetadataChanges: true },
      (snap) => setState(!snap.exists() && snap.metadata.fromCache ? { uid, error: true } : { uid, value: snap.exists() }),
      () => setState({ uid, error: true }),
    );
  }, [uid]);
  return remote(state, uid);
}

/** Retira a autorização dos dados do corpo e apaga o que veio dela: as respostas do cadastro e todos os pesos. */
export function withdrawBodyData(uid: string) {
  const { db } = firebase();
  const consents = collection(db, 'users', uid, 'consents');
  const work = async () => {
    // Direto do servidor: uma cópia velha no aparelho deixaria pesos para trás.
    const [days, grants] = await Promise.all([getDocsFromServer(weights(uid)), getDocsFromServer(query(consents, where('purpose', '==', 'dados_corpo')))]);
    const trips = withdrawal(days.docs.map((d) => d.id), grants.docs.map((d) => ({ id: d.id, withdrawnAt: d.data().withdrawnAt })));
    for (const trip of trips) {
      const batch = writeBatch(db);
      for (const day of trip.days) batch.delete(doc(weights(uid), day));
      for (const id of trip.grants) batch.update(doc(consents, id), { withdrawnAt: serverTimestamp() });
      if (trip.last) batch.delete(body(uid));
      await batch.commit();
    }
  };
  return withTimeout(work());
}

/** O dia é o id: salvar de novo no mesmo dia troca o número, sem duplicar. */
export const saveWeight = (uid: string, day: string, weightKg: number) =>
  withTimeout(setDoc(doc(weights(uid), day), { weightKg, source: 'manual', updatedAt: serverTimestamp() }));

/** O peso do começo mora junto das outras respostas: sai só o número. */
export const deleteWeight = (uid: string, { day, start }: Weight) =>
  withTimeout(start ? updateDoc(body(uid), { weightKg: null }) : deleteDoc(doc(weights(uid), day)));
