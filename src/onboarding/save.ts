import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { LEGAL_VERSION } from '@/legal/documents';
import { useAuth } from '@/lib/auth';
import { healthConsent } from '@/lib/consent';
import { firebase } from '@/lib/firebase';
import { adopt, grantFor } from '@/lib/steps/store';
import { notify } from '@/components/toast';
import { claimUsername } from '@/profile/edit';
import { useDraft } from './draft';
import { answersToSave, firstName, type Answers } from './flow';

/** Grava tudo junto: ou vão as respostas e os consentimentos, ou nada. Devolve o registro do consentimento de saúde, se houve. */
async function saveOnboarding(uid: string, answers: Answers): Promise<string | null> {
  const { db } = firebase();
  const batch = writeBatch(db);
  const { general, body } = answersToSave(answers);
  batch.set(doc(db, 'users', uid, 'private', 'onboarding'), { ...general, updatedAt: serverTimestamp() });
  if (body) {
    batch.set(doc(db, 'users', uid, 'private', 'body'), { ...body, updatedAt: serverTimestamp() });
    batch.set(doc(collection(db, 'users', uid, 'consents')), { purpose: 'dados_corpo', textVersion: LEGAL_VERSION, grantedAt: serverTimestamp(), withdrawnAt: null });
  }
  let health: string | null = null;
  if (answers.health) {
    const record = doc(collection(db, 'users', uid, 'consents'));
    batch.set(record, healthConsent(grantFor(answers.health)));
    health = record.id;
  }
  await batch.commit();
  return health;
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
      .then((consentId) => {
        clear();
        // Separado das respostas: um @ que outra pessoa pegou no meio do caminho não pode segurar o cadastro.
        if (answers.username)
          claimUsername(uid, answers.username, firstName(answers.name), answers.privateAccount).catch(() =>
            notify(`Não deu para ficar com @${answers.username}`, { action: { label: 'Escolher', onPress: () => router.push('/editar-perfil') } }),
          );
        // A pessoa já liberou a leitura na tela do celular. Com o consentimento gravado, ela começa.
        if (consentId && answers.health) adopt(uid, answers.health, consentId);
      })
      .catch((e: unknown) => console.warn('Onboarding ainda não foi salvo; as respostas continuam neste aparelho.', e))
      .finally(() => {
        saving.current = false;
      });
  }, [answers, claim, clear, ready, uid]);
}
