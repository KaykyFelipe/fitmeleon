import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { firebase, isFirebaseConfigured } from './firebase';

type AuthState = {
  /** Ainda descobrindo se há sessão salva. */
  loading: boolean;
  user: User | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

/**
 * Acesso simples para testes (versão 1): e-mail e senha do Firebase Authentication.
 * A tela de login desenhada (v6 e v7) volta na etapa 6.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return onAuthStateChanged(firebase().auth, (next) => {
      setUser(next);
      setLoading(false);
    });
  }, []);

  const value: AuthState = {
    loading,
    user,
    signIn: async (email, password) => {
      await signInWithEmailAndPassword(firebase().auth, email.trim(), password);
    },
    signUp: async (email, password) => {
      await createUserWithEmailAndPassword(firebase().auth, email.trim(), password);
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
