import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

import { codeOf, isCancelled } from '@/lib/account';
import type { Login } from './types';

/** No navegador, a janela do próprio Firebase. */
export const google: Login = {
  ready: true,
  signIn: async (auth) => {
    const provider = new GoogleAuthProvider();
    // Sempre deixa escolher a conta, mesmo com uma só conectada no navegador.
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      return await signInWithPopup(auth, provider);
    } catch (e) {
      if (!isCancelled(codeOf(e))) throw e;
      return null;
    }
  },
};
