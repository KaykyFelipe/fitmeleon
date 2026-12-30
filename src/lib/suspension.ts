import * as Application from 'expo-application';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import type { User } from 'firebase/auth';
import { doc, getDocFromServer, onSnapshot, serverTimestamp, setDoc, type DocumentData, type Timestamp } from 'firebase/firestore';
import { Platform } from 'react-native';

import { firebase } from './firebase';

/**
 * Conta suspensa pelos donos do app (docs/especificacao.md, "Suspensão"). Quem segura a conta são as regras do banco; aqui o app
 * mostra o motivo e, se a pessoa não pode criar outra, deixa uma marca do aparelho e do e-mail dela. Só quem foi suspenso é marcado.
 */
export type Suspension = {
  reason: string;
  /** Nulo: sem prazo. */
  until: Date | null;
  again: boolean;
};

/** No banco, "sem prazo" é uma data que não chega. */
const NEVER_YEAR = 9000;
const active = (until: unknown): until is Timestamp => ((until as Timestamp | undefined)?.toMillis?.() ?? 0) > Date.now();

function toSuspension(d: DocumentData | undefined): Suspension | null {
  if (!active(d?.until)) return null;
  const until = d.until.toDate() as Date;
  return { reason: typeof d.reason === 'string' ? d.reason : '', until: until.getFullYear() >= NEVER_YEAR ? null : until, again: d.again === true };
}

const DEVICE = 'fitmeleon.aparelho';
const digest = (text: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);

/** No iPhone, um número sorteado que fica no chaveiro, mesmo sem o app, e só nasce quando a conta é suspensa. No Android, o número que o sistema dá ao app. */
async function deviceKey(create: boolean): Promise<string | null> {
  if (Platform.OS === 'android') return `d_${await digest(`fitmeleon ${Application.getAndroidId()}`)}`;
  if (Platform.OS !== 'ios') return null;
  let saved = await SecureStore.getItemAsync(DEVICE);
  if (!saved && create) {
    saved = `d_${await digest(Crypto.randomUUID())}`;
    await SecureStore.setItemAsync(DEVICE, saved);
  }
  return saved;
}
const emailKey = async (user: User) => (user.email ? `e_${await digest(user.email.toLowerCase())}` : null);

const markDoc = (key: string) => doc(firebase().db, 'suspendedMarks', key);

async function mark(user: User, until: Timestamp) {
  const keys = await Promise.all([deviceKey(true), emailKey(user)]);
  await Promise.all(keys.filter((k) => k !== null).map((k) => setDoc(markDoc(k), { uid: user.uid, until, at: serverTimestamp() })));
}

const held = async (key: string | null) => key !== null && active((await getDocFromServer(markDoc(key))).data()?.until);

/** Este aparelho já teve uma conta suspensa que não pode criar outra. Sem resposta do servidor, vale que não. */
export const isDeviceHeld = () => deviceKey(false).then(held).catch(() => false);
/** O mesmo, também pelo e-mail de quem acabou de criar a conta. */
export const isHeld = async (user: User) => (await isDeviceHeld()) || (await emailKey(user).then(held).catch(() => false));

/** Acompanha ao vivo: a tela muda na hora em que um dono suspende ou reativa. O prazo que vence também libera. */
export function watchSuspension(user: User, onChange: (found: Suspension | null) => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const DAY_MS = 86_400_000;
  const stop = onSnapshot(
    doc(firebase().db, 'suspensions', user.uid),
    (snap) => {
      const data = snap.data();
      const tell = () => {
        clearTimeout(timer);
        const found = toSuspension(data);
        onChange(found);
        if (found?.until) timer = setTimeout(tell, Math.min(DAY_MS, Math.max(1000, found.until.getTime() - Date.now() + 500)));
      };
      tell();
      if (data && data.again === false && active(data.until)) mark(user, data.until).catch(() => {});
    },
    // Sem as regras novas, ninguém está suspenso.
    () => onChange(null),
  );
  return () => {
    clearTimeout(timer);
    stop();
  };
}
