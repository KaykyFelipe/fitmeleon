import { requireOptionalNativeModule } from 'expo';
import { OAuthProvider, reauthenticateWithCredential, signInWithCredential, type OAuthCredential } from 'firebase/auth';

import { codeOf } from '@/lib/account';
import { secretOfTheTime } from './secret';
import { LoginError, type Login } from './types';

/** Só funciona num app assinado com conta paga da Apple. Por isso o botão espera a chave no `.env` (docs/como-rodar.md). */
const ON = process.env.EXPO_PUBLIC_APPLE_LOGIN === '1';

/** A janela da Apple, com o rosto ou a digital. Pede só o e-mail: o nome a pessoa escreve no perfil. */
async function ask(): Promise<OAuthCredential | null> {
  const { AppleAuthenticationScope, signInAsync } = await import('expo-apple-authentication');
  const nonce = await secretOfTheTime();
  let token: string | null;
  try {
    ({ identityToken: token } = await signInAsync({ requestedScopes: [AppleAuthenticationScope.EMAIL], nonce: await nonce.hash('hex') }));
  } catch (e) {
    if (codeOf(e) === 'ERR_REQUEST_CANCELED') return null;
    throw new LoginError('apple/falhou', e);
  }
  if (!token) throw new LoginError('apple/falhou');
  // A Apple assina o resumo do segredo; o Firebase confere com o segredo inteiro.
  return new OAuthProvider('apple.com').credential({ idToken: token, rawNonce: nonce.secret });
}

export const apple: Login = {
  ready: Boolean(ON && requireOptionalNativeModule('ExpoAppleAuthentication') && requireOptionalNativeModule('ExpoCrypto')),
  signIn: async (auth) => {
    const proof = await ask();
    return proof && signInWithCredential(auth, proof);
  },
  prove: async (user) => {
    const proof = await ask();
    if (proof) await reauthenticateWithCredential(user, proof);
    return proof !== null;
  },
};
