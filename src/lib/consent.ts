import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, doc, getDocsFromServer, limit, onSnapshot, query, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';

import { LEGAL_VERSION } from '@/legal/documents';
import type { HealthPart } from '@/lib/steps/types';
import { withTimeout } from '@/workouts/save';
import { firebase } from './firebase';

/**
 * Aceite dos termos, guardado em users/{uid}/consents (docs/especificacao.md, seções 6 e 9).
 * - `pending`: ainda não aceitou a versão atual.
 * - `unavailable`: não deu para consultar o servidor (sem internet, por exemplo).
 */
export type TermsStatus = 'loading' | 'pending' | 'accepted' | 'unavailable';

/** O consentimento de saúde não entra aqui: ele é pedido separado, ao conectar a saúde. */
const PURPOSES = ['termos', 'privacidade', 'maior_de_18'] as const;

const recordOf = (purpose: (typeof PURPOSES)[number]) => `${purpose}_${LEGAL_VERSION}`;
const consentDoc = (uid: string, purpose: (typeof PURPOSES)[number]) => doc(firebase().db, 'users', uid, 'consents', recordOf(purpose));
/** O registro do aceite da Política de hoje. Os pedidos à IA vão com ele, e a regra do banco confere a versão. */
export const POLICY_RECORD = recordOf('privacidade');

/** Quem já aceitou esta versão neste aparelho. Com isso, o app abre na hora e também sem internet, em vez de pedir o aceite de novo. */
const KEY = 'fitmeleon.aceite';
const mark = (uid: string) => `${uid} ${LEGAL_VERSION}`;
const acceptedHere = (uid: string) => AsyncStorage.getItem(KEY).then((saved) => saved === mark(uid)).catch(() => false);

/** Nunca aceitou nenhuma versão: a conta acabou de nascer, ou a pessoa parou no meio do cadastro. */
async function neverAccepted(uid: string): Promise<boolean> {
  const found = await getDocsFromServer(query(collection(firebase().db, 'users', uid, 'consents'), where('purpose', '==', 'termos'), limit(1)));
  return found.empty;
}

/**
 * Os três registros são gravados juntos, então basta acompanhar o dos termos.
 * `newcomer`: ainda não fez o cadastro. Serve para quem entra com o Google ou a Apple sem ter conta.
 */
export function watchTerms(uid: string, onChange: (status: TermsStatus, newcomer: boolean) => void) {
  let alive = true;
  let remembered = false;
  let newcomer: boolean | null = null;
  let stop = () => {};
  const tell = (status: TermsStatus) => {
    if (alive) onChange(status, newcomer === true);
  };
  const missing = async () => {
    remembered = false;
    AsyncStorage.removeItem(KEY).catch(() => {});
    try {
      newcomer ??= await neverAccepted(uid);
      tell('pending');
    } catch {
      tell('unavailable');
    }
  };
  void acceptedHere(uid).then((here) => {
    if (!alive) return;
    remembered = here;
    if (here) tell('accepted');
    stop = onSnapshot(
      consentDoc(uid, 'termos'),
      { includeMetadataChanges: true },
      (snapshot) => {
        // Espera o servidor confirmar a gravação antes de liberar o app.
        if (snapshot.metadata.hasPendingWrites) return;
        if (snapshot.exists()) {
          remembered = true;
          AsyncStorage.setItem(KEY, mark(uid)).catch(() => {});
          tell('accepted');
        } else if (!snapshot.metadata.fromCache) void missing();
        else if (!remembered) tell('unavailable');
      },
      () => {
        if (!remembered) tell('unavailable');
      },
    );
  });
  return () => {
    alive = false;
    stop();
  };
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

/** Como o consentimento de saúde fica registrado: o que a pessoa liberou e de onde vem. Um registro novo a cada mudança. */
export type HealthGrant = { categories: HealthPart[]; sources: string[] };
export const healthConsent = (grant: HealthGrant) => ({ purpose: 'saude', textVersion: LEGAL_VERSION, ...grant, grantedAt: serverTimestamp(), withdrawnAt: null });

/** `saved` termina quando o banco confirma. Sem internet, ele falha depois de um tempo. */
export function grantHealth(uid: string, grant: HealthGrant): { id: string; saved: Promise<void> } {
  const record = doc(collection(firebase().db, 'users', uid, 'consents'));
  return { id: record.id, saved: withTimeout(setDoc(record, healthConsent(grant))) };
}

/** Sem internet, a retirada sobe depois. No aparelho, ela já vale. */
export const withdrawHealth = (uid: string, id: string) =>
  updateDoc(doc(firebase().db, 'users', uid, 'consents', id), { withdrawnAt: serverTimestamp() }).catch(() => {});
