import { requireOptionalNativeModule } from 'expo';
import { openAuthSessionAsync } from 'expo-web-browser';
import { GoogleAuthProvider, reauthenticateWithCredential, signInWithCredential, type OAuthCredential } from 'firebase/auth';

import { codeFrom, googlePage, redirectOf, tokenRequest, urlSafe } from './google-flow';
import { secretOfTheTime } from './secret';
import { LoginError, type Login } from './types';

const CLIENT = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

/** A página do Google numa janela segura do iPhone. O app não vê a senha: recebe um código, que troca pela prova de quem é a pessoa. */
async function ask(): Promise<OAuthCredential | null> {
  if (!CLIENT) throw new LoginError('google/configuracao');
  const [state, verifier] = await Promise.all([secretOfTheTime(), secretOfTheTime()]);
  const page = googlePage({ clientId: CLIENT, state: state.secret, challenge: urlSafe(await verifier.hash('base64')) });
  const back = await openAuthSessionAsync(page, redirectOf(CLIENT));
  if (back.type !== 'success') return null;
  let token: string | undefined;
  try {
    const code = codeFrom(back.url, state.secret);
    if (code === null) return null;
    const answer = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: tokenRequest({ clientId: CLIENT, code, verifier: verifier.secret }),
    });
    ({ id_token: token } = (await answer.json()) as { id_token?: string });
  } catch (e) {
    throw new LoginError('google/falhou', e);
  }
  if (!token) throw new LoginError('google/falhou');
  return GoogleAuthProvider.credential(token);
}

export const google: Login = {
  ready: Boolean(CLIENT && requireOptionalNativeModule('ExpoCrypto')),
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
