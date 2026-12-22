import { doc, onSnapshot, serverTimestamp, writeBatch } from 'firebase/firestore';

import { LEGAL_VERSION } from '@/legal/documents';
import { firebase } from './firebase';

/**
 * Aceite dos termos, guardado em users/{uid}/consents (docs/especificacao.md, seções 6 e 9).
 * - `pending`: ainda não aceitou a versão atual.
 * - `unavailable`: não deu para consultar o servidor (sem internet, por exemplo).
 */
export type TermsStatus = 'loading' | 'pending' | 'accepted' | 'unavailable';

/** O consentimento de saúde não entra aqui: ele é pedido separado, ao conectar a saúde. */
const PURPOSES = ['termos', 'privacidade', 'maior_de_18'] as const;

const consentDoc = (uid: string, purpose: (typeof PURPOSES)[number]) =>
  doc(firebase().db, 'users', uid, 'consents', `${purpose}_${LEGAL_VERSION}`);

/** Os três registros são gravados juntos, então basta acompanhar o dos termos. */
export function watchTerms(uid: string, onChange: (status: TermsStatus) => void) {
  return onSnapshot(
    consentDoc(uid, 'termos'),
    { includeMetadataChanges: true },
    (snapshot) => {
      // Espera o servidor confirmar a gravação antes de liberar o app.
      if (snapshot.metadata.hasPendingWrites) return;
      if (snapshot.exists()) onChange('accepted');
      else onChange(snapshot.metadata.fromCache ? 'unavailable' : 'pending');
    },
    () => onChange('unavailable'),
  );
}

export async function acceptTerms(uid: string) {
  const batch = writeBatch(firebase().db);
  for (const purpose of PURPOSES) {
    batch.set(consentDoc(uid, purpose), {
      purpose,
      textVersion: LEGAL_VERSION,
      grantedAt: serverTimestamp(),
      withdrawnAt: null,
    });
  }
  await batch.commit();
}
