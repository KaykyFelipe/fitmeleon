import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAdditionalUserInfo,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword,
  type User,
} from 'firebase/auth';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { eraseAccount } from '@/profile/erase';
import { codeOf, HELD } from './account';
import { watchTerms, type TermsStatus } from './consent';
import { firebase, isFirebaseConfigured } from './firebase';
import { apple } from './login/apple';
import { google } from './login/google';
import { isDeviceHeld, isHeld, watchSuspension, type Suspension } from './suspension';

type AuthState = {
  /** Ainda descobrindo se há sessão salva. */
  loading: boolean;
  user: User | null;
  /** Situação do aceite dos termos da pessoa logada. */
  terms: TermsStatus;
  /** Tem conta, mas ainda não fez o cadastro: entrou com o Google ou a Apple sem ter conta, ou parou no meio. */
  newcomer: boolean;
  /** Suspensa pelos donos do app: só a tela do aviso abre. */
  suspension: Suspension | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  /** Com o Google ou a Apple. Quem desiste no meio não recebe erro. Diz se a conta nasceu agora. */
  signInWith: (which: keyof typeof logins) => Promise<boolean>;
  /** Manda o link que cria uma senha nova. Não diz se o e-mail tem conta, para ninguém descobrir quem usa o app. */
  sendPasswordLink: (email: string) => Promise<void>;
  /** Só para quem já tem senha. Os outros aparelhos saem da conta. */
  changePassword: (current: string, next: string) => Promise<void>;
  /** Confirma quem é a pessoa e apaga a conta com tudo dentro. `false`: ela desistiu na janela do Google ou da Apple. */
  deleteAccount: (password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
};

/** Os jeitos de entrar sem senha. Cada um diz se funciona neste aparelho (`ready`). */
export const logins = { google, apple };

const AuthContext = createContext<AuthState | null>(null);

/**
 * E-mail e senha do Firebase Authentication,
 * mais o Google e, no iPhone, a Apple.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [termsOf, setTermsOf] = useState<{ uid: string; status: TermsStatus; newcomer: boolean } | null>(null);
  /** Os consentimentos saem um instante antes da conta: sem isto, a tela de aceite apareceria no meio. */
  const [erasing, setErasing] = useState(false);
  const [suspended, setSuspended] = useState<{ uid: string; value: Suspension | null } | null>(null);
  const uid = user?.uid;

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return onAuthStateChanged(firebase().auth, (next) => {
      setUser(next);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!uid) return;
    return watchTerms(uid, (status, newcomer) => setTermsOf({ uid, status, newcomer }));
  }, [uid]);

  useEffect(() => {
    if (!user) return;
    return watchSuspension(user, (value) => setSuspended({ uid: user.uid, value }));
  }, [user]);

  // O aceite de uma conta nunca vale para outra.
  const mine = termsOf?.uid === uid ? termsOf : null;
  const value: AuthState = {
    loading,
    user,
    terms: erasing ? 'accepted' : (mine?.status ?? 'loading'),
    newcomer: !erasing && mine !== null && mine.newcomer && mine.status !== 'accepted',
    suspension: suspended?.uid === uid ? (suspended?.value ?? null) : null,
    signIn: async (email, password) => {
      await signInWithEmailAndPassword(firebase().auth, email.trim(), password);
    },
    signUp: async (email, password) => {
      if (await isDeviceHeld()) throw held();
      await refuseHeld((await createUserWithEmailAndPassword(firebase().auth, email.trim(), password)).user);
    },
    signInWith: async (which) => {
      const entered = await logins[which].signIn(firebase().auth);
      const born = entered !== null && getAdditionalUserInfo(entered)?.isNewUser === true;
      if (born) await refuseHeld(entered.user);
      return born;
    },
    sendPasswordLink: async (email) => {
      try {
        await sendPasswordResetEmail(firebase().auth, email.trim());
      } catch (e) {
        if (codeOf(e) !== 'auth/user-not-found') throw e;
      }
    },
    changePassword: async (current, next) => {
      const { currentUser } = firebase().auth;
      if (!currentUser?.email) throw new Error('Trocar a senha pede uma conta com e-mail.');
      // O Firebase só troca a senha de quem acabou de provar que é o dono da conta.
      await reauthenticateWithCredential(currentUser, EmailAuthProvider.credential(currentUser.email, current));
      await updatePassword(currentUser, next);
    },
    deleteAccount: async (password) => {
      const { currentUser } = firebase().auth;
      if (!currentUser) throw new Error('Não há conta aberta.');
      const proof = proofOf(currentUser);
      if (proof === 'password') await reauthenticateWithCredential(currentUser, EmailAuthProvider.credential(currentUser.email ?? '', password));
      else if (proof === 'recent') await provenNow(currentUser);
      else if (!(await logins[proof].prove(currentUser))) return false;
      setErasing(true);
      try {
        await eraseAccount(currentUser);
      } finally {
        setErasing(false);
      }
      void google.forget?.().catch(() => {});
      return true;
    },
    signOut: async () => {
      void google.forget?.().catch(() => {});
      await firebaseSignOut(firebase().auth);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

const held = () => Object.assign(new Error('Conta suspensa neste aparelho.'), { code: HELD });
/** Quem foi suspenso sem poder criar outra: a conta que acabou de nascer sai na hora. As que já existiam no aparelho entram normalmente. */
async function refuseHeld(user: User) {
  if (!(await isHeld(user))) return;
  await user.delete().catch(() => firebaseSignOut(firebase().auth));
  throw held();
}

/** A conta tem senha, ou só entra com o Google ou a Apple? */
export const hasPassword = (user: User) => user.providerData.some((p) => p.providerId === EmailAuthProvider.PROVIDER_ID);

/** Como a pessoa prova que a conta é dela. `recent`: neste aparelho não dá para perguntar, então vale só se ela acabou de entrar. */
export function proofOf(user: User): 'password' | 'google' | 'apple' | 'recent' {
  if (hasPassword(user)) return 'password';
  const uses = (id: string) => user.providerData.some((p) => p.providerId === id);
  if (google.ready && uses('google.com')) return 'google';
  return apple.ready && uses('apple.com') ? 'apple' : 'recent';
}

const RECENT_MS = 4 * 60_000;
async function provenNow(user: User) {
  const { authTime } = await user.getIdTokenResult(true);
  if (Date.now() - Date.parse(authTime) > RECENT_MS) throw Object.assign(new Error('Entrou há muito tempo.'), { code: 'auth/requires-recent-login' });
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return value;
}
