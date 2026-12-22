import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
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
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

/**
 * Acesso simples para testes (versão 1): e-mail e senha do Firebase Authentication,
 * mais o Google no navegador.
 * A tela de login desenhada (v6 e v7) volta na etapa 6.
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
    signOut: () => firebaseSignOut(firebase().auth),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth precisa estar dentro de <AuthProvider>.');
  return value;
}
