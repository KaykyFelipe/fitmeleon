import { LoginError, type Login } from './types';

/** Só no iPhone. Quem criou a conta lá entra aqui com e-mail e senha, depois de criar uma em Configurações. */
export const apple: Login = {
  ready: false,
  signIn: async () => {
    throw new LoginError('apple/falhou');
  },
  prove: async () => {
    throw new LoginError('apple/falhou');
  },
};
