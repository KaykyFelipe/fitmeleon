import { FirebaseError } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updatePassword,
  type User,
} from 'firebase/auth';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { watchTerms, type TermsStatus } from './consent';
import { firebase, isFirebaseConfigured } from './firebase';

type AuthState = {
  /** Ainda descobrindo se há sessão salva. */
  loading: boolean;
  user: User | null;
  /** Situação do aceite dos termos da pessoa logada. */
  terms: TermsStatus;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  /** Abre a janela do Google. Só funciona no navegador; no celular o login com Google chega na etapa 6. */
  signInWithGoogle: () => Promise<void>;
  /** Manda o link que cria uma senha nova. Não diz se o e-mail tem conta, para ninguém descobrir quem usa o app. */
  sendPasswordLink: (email: string) => Promise<void>;
  /** Só para quem já tem senha. Os outros aparelhos saem da conta. */
  changePassword: (current: string, next: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

/**
 * E-mail e senha do Firebase Authentication,
 * mais o Google no navegador.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [termsOf, setTermsOf] = useState<{ uid: string; status: TermsStatus } | null>(null);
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
    return watchTerms(uid, (status) => setTermsOf({ uid, status }));
  }, [uid]);

  const value: AuthState = {
    loading,
    user,
    // O aceite de uma conta nunca vale para outra.
    terms: termsOf && termsOf.uid === uid ? termsOf.status : 'loading',
    signIn: async (email, password) => {
      await signInWithEmailAndPassword(firebase().auth, email.trim(), password);
    },
    signUp: async (email, password) => {
      await createUserWithEmailAndPassword(firebase().auth, email.trim(), password);
    },
    signInWithGoogle: async () => {
      const provider = new GoogleAuthProvider();
      // Sempre deixa escolher a conta, mesmo com uma só conectada no navegador.
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(firebase().auth, provider);
    },
    sendPasswordLink: async (email) => {
      try {
        await sendPasswordResetEmail(firebase().auth, email.trim());
      } catch (e) {
        if (!(e instanceof FirebaseError && e.code === 'auth/user-not-found')) throw e;
      }
    },
    changePassword: async (current, next) => {
      const { currentUser } = firebase().auth;
      if (!currentUser?.email) throw new Error('Trocar a senha pede uma conta com e-mail.');
      // O Firebase só troca a senha de quem acabou de provar que é o dono da conta.
      await reauthenticateWithCredential(currentUser, EmailAuthProvider.credential(currentUser.email, current));
      await updatePassword(currentUser, next);
    },
    signOut: () => firebaseSignOut(firebase().auth),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** A conta tem senha, ou só entra com o Google? */
export const hasPassword = (user: User) => user.providerData.some((p) => p.providerId === EmailAuthProvider.PROVIDER_ID);

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return value;
}
