import { requireOptionalNativeModule } from 'expo';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';

import { codeOf } from '@/lib/account';
import { androidFailure } from './google-flow';
import { LoginError, type Login } from './types';

/** Em `modules/fitmeleon-android`. Um app instalado antes dela fica sem o botão. */
const native = requireOptionalNativeModule<{ signIn(webClientId: string): Promise<string>; forget(): Promise<void> }>('GoogleSignIn');
/** O Android usa o identificador do app da Web: é para ele que o Google assina a prova de quem é a pessoa. */
const CLIENT = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

/** A janela de contas do próprio Android. */
export const google: Login = {
  ready: Boolean(native && CLIENT),
  signIn: async (auth) => {
    if (!native || !CLIENT) throw new LoginError('google/configuracao');
    let token: string;
    try {
      token = await native.signIn(CLIENT);
    } catch (e) {
      const why = androidFailure(codeOf(e), e instanceof Error ? e.message : undefined);
      if (why === 'desistiu') return null;
      throw new LoginError(why, e);
    }
    return signInWithCredential(auth, GoogleAuthProvider.credential(token));
  },
  forget: async () => native?.forget(),
};
