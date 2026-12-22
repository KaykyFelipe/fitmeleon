import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { useEffect, useRef } from 'react';

import { LEGAL_VERSION } from '@/legal/documents';
import { useAuth } from '@/lib/auth';
import { firebase } from '@/lib/firebase';
import { health } from '@/lib/health';
import { useDraft } from './draft';
import { answersToSave, type Answers } from './flow';

/** Grava tudo junto: ou vão as respostas e os consentimentos, ou nada. */
async function saveOnboarding(uid: string, answers: Answers) {
  const { db } = firebase();
  const batch = writeBatch(db);
  const { general, body } = answersToSave(answers);
  const consent = (purpose: string, extra: object = {}) =>
    batch.set(doc(collection(db, 'users', uid, 'consents')), {
      purpose,
      textVersion: LEGAL_VERSION,
      grantedAt: serverTimestamp(),
      withdrawnAt: null,
      ...extra,
    });

  batch.set(doc(db, 'users', uid, 'private', 'onboarding'), { ...general, updatedAt: serverTimestamp() });
  if (body) {
    batch.set(doc(db, 'users', uid, 'private', 'body'), { ...body, updatedAt: serverTimestamp() });
    consent('dados_corpo');
  }
  if (answers.healthOptIn) {
    const categories = Object.entries(answers.healthGroups).filter(([, on]) => on).map(([name]) => name);
    consent('saude', { categories });
  }
  await batch.commit();
}

/** Leva as respostas para a conta assim que a pessoa aceita os termos. Se falhar, tenta de novo ao reabrir o app. */
export function useSaveOnboarding() {
  const { user, terms } = useAuth();
  const { answers, finished, owner, loaded, claim, clear } = useDraft();
  const saving = useRef(false);
  const uid = user?.uid;
  const ready = loaded && finished && Boolean(uid) && terms === 'accepted' && (owner === null || owner === uid);

  useEffect(() => {
    if (!ready || !uid || saving.current) return;
    saving.current = true;
    claim(uid);
    saveOnboarding(uid, answers)
      .then(async () => {
        clear();
        // O consentimento já está gravado: agora o celular pode abrir o pedido dele.
        if (answers.healthOptIn && (await health.availability()) === 'available') await health.requestAccess();
      })
      .catch((e: unknown) => console.warn('Onboarding ainda não foi salvo; as respostas continuam neste aparelho.', e))
      .finally(() => {
        saving.current = false;
      });
  }, [answers, claim, clear, ready, uid]);
}
