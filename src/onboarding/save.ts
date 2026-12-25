import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { useEffect, useRef } from 'react';

import { LEGAL_VERSION } from '@/legal/documents';
import { useAuth } from '@/lib/auth';
import { firebase } from '@/lib/firebase';
import { health, type HealthNeed } from '@/lib/health';
import { adoptHealth } from '@/lib/steps/store';
import { useDraft } from './draft';
import { answersToSave, type Answers } from './flow';

/** Grava tudo junto: ou vão as respostas e os consentimentos, ou nada. Devolve o registro do consentimento de saúde, se houve. */
async function saveOnboarding(uid: string, answers: Answers): Promise<string | null> {
  const { db } = firebase();
  const batch = writeBatch(db);
  const { general, body } = answersToSave(answers);
  const consent = (purpose: string, extra: object = {}) => {
    const record = doc(collection(db, 'users', uid, 'consents'));
    batch.set(record, {
      purpose,
      textVersion: LEGAL_VERSION,
      grantedAt: serverTimestamp(),
      withdrawnAt: null,
      ...extra,
    });
    return record.id;
  };

  batch.set(doc(db, 'users', uid, 'private', 'onboarding'), { ...general, updatedAt: serverTimestamp() });
  if (body) {
    batch.set(doc(db, 'users', uid, 'private', 'body'), { ...body, updatedAt: serverTimestamp() });
    consent('dados_corpo');
  }
  let health: string | null = null;
  if (answers.healthOptIn) {
    const categories = Object.entries(answers.healthGroups).filter(([, on]) => on).map(([name]) => name);
    health = consent('saude', { categories });
  }
  await batch.commit();
  return health;
}

/** O consentimento já está gravado: agora o celular pode abrir o pedido dele, em uma tela só. */
async function openHealth(uid: string, groups: Answers['healthGroups'], consentId: string) {
  const needs: HealthNeed[] = [];
  if (groups.stepsEnergy) needs.push('daily');
  if (groups.workouts || groups.distanceRoutes) needs.push('workouts');
  if (needs.length === 0 || (await health.availability()) !== 'available') return;
  if ((await health.requestAccess(needs)).includes('daily')) adoptHealth(uid, consentId);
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
      .then(async (consentId) => {
        clear();
        if (consentId) await openHealth(uid, answers.healthGroups, consentId);
      })
      .catch((e: unknown) => console.warn('Onboarding ainda não foi salvo; as respostas continuam neste aparelho.', e))
      .finally(() => {
        saving.current = false;
      });
  }, [answers, claim, clear, ready, uid]);
}
