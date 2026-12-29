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

import { codeOf } from './account';
import { watchTerms, type TermsStatus } from './consent';
import { firebase, isFirebaseConfigured } from './firebase';
import { apple } from './login/apple';
import { google } from './login/google';

type AuthState = {
  /** Ainda descobrindo se há sessão salva. */
  loading: boolean;
  user: User | null;
  /** Situação do aceite dos termos da pessoa logada. */
  terms: TermsStatus;
  /** Tem conta, mas ainda não fez o cadastro: entrou com o Google ou a Apple sem ter conta, ou parou no meio. */
  newcomer: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  /** Com o Google ou a Apple. Quem desiste no meio não recebe erro. Diz se a conta nasceu agora. */
  signInWith: (which: keyof typeof logins) => Promise<boolean>;
  /** Manda o link que cria uma senha nova. Não diz se o e-mail tem conta, para ninguém descobrir quem usa o app. */
  sendPasswordLink: (email: string) => Promise<void>;
  /** Só para quem já tem senha. Os outros aparelhos saem da conta. */
  changePassword: (current: string, next: string) => Promise<void>;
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

  // O aceite de uma conta nunca vale para outra.
  const mine = termsOf?.uid === uid ? termsOf : null;
  const value: AuthState = {
    loading,
    user,
    terms: mine?.status ?? 'loading',
    newcomer: mine !== null && mine.newcomer && mine.status !== 'accepted',
    signIn: async (email, password) => {
      await signInWithEmailAndPassword(firebase().auth, email.trim(), password);
    },
    signUp: async (email, password) => {
      await createUserWithEmailAndPassword(firebase().auth, email.trim(), password);
    },
    signInWith: async (which) => {
      const entered = await logins[which].signIn(firebase().auth);
      return entered !== null && getAdditionalUserInfo(entered)?.isNewUser === true;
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
    signOut: async () => {
      void google.forget?.().catch(() => {});
      await firebaseSignOut(firebase().auth);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** A conta tem senha, ou só entra com o Google ou a Apple? */
export const hasPassword = (user: User) => user.providerData.some((p) => p.providerId === EmailAuthProvider.PROVIDER_ID);

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return value;
}
