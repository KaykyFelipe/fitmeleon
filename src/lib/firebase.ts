import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, initializeAuth, type Auth, type Persistence } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getFirestore as getLite, type Firestore as Lite } from 'firebase/firestore/lite';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { Platform } from 'react-native';

/**
 * Configuração pública do Firebase, lida do arquivo `.env` (veja `.env.example`).
 * Esses valores identificam o projeto e não são segredos: quem protege os dados são as Security Rules.
 */
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

/** O app abre mesmo sem Firebase configurado, mostrando um aviso no lugar das telas que dependem dele. */
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

type FirebaseServices = {
  app: FirebaseApp; auth: Auth; db: Firestore;
  /**
   * O mesmo banco, sem guardar cópia no celular. Arquivo dentro de um documento, como a foto do prato, só pode ir por aqui: para medir a
   * cópia, o `db` refaz o arquivo de um jeito que não cabe na memória de chamadas do celular, e o aplicativo fecha.
   */
  lite: Lite;
  storage: FirebaseStorage;
};

let services: FirebaseServices | null = null;

function createAuth(app: FirebaseApp): Auth {
  if (Platform.OS === 'web') return getAuth(app);
  // O build react-native do SDK exporta getReactNativePersistence, mas os tipos públicos não o declaram.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getReactNativePersistence } = require('firebase/auth') as {
    getReactNativePersistence: (storage: typeof AsyncStorage) => Persistence;
  };
  try {
    // Guarda a sessão no aparelho: a conta continua aberta ao fechar o app, em qualquer jeito de entrar.
    return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    // Já existe, com a mesma configuração: acontece quando o código recarrega no desenvolvimento.
    return getAuth(app);
  }
}

/** Devolve os serviços do Firebase, criados uma única vez. Lança erro se o `.env` não estiver preenchido. */
export function firebase(): FirebaseServices {
  if (!isFirebaseConfigured) {
    throw new Error('Firebase não configurado: preencha o arquivo .env (veja .env.example).');
  }
  if (!services) {
    const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    const auth = createAuth(app);
    // O idioma do e-mail de recuperar a senha, da página onde a senha nova é criada e da janela do Google.
    auth.languageCode = 'pt-BR';
    services = {
      app,
      auth,
      db: getFirestore(app),
      lite: getLite(app),
      storage: getStorage(app),
    };
  }
  return services;
}
