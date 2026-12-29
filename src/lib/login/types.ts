import type { Auth } from 'firebase/auth';

/** Um jeito de entrar sem senha. Cada plataforma tem o seu arquivo. */
export type Login = {
  /** Este aparelho e este `.env` têm o que é preciso? Sem isso, o botão não aparece. */
  ready: boolean;
  /** Termina sem erro e sem entrar quando a pessoa desiste. */
  signIn: (auth: Auth) => Promise<void>;
  /** Ao sair da conta, para a próxima vez perguntar de novo qual usar. */
  forget?: () => Promise<void>;
};

/** Erro com um código de `src/lib/account.ts`, como os do Firebase. */
export class LoginError extends Error {
  constructor(readonly code: string, cause?: unknown) {
    super(code, { cause });
  }
}
