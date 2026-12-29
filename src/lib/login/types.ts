import type { Auth, User, UserCredential } from 'firebase/auth';

/** Um jeito de entrar sem senha. Cada plataforma tem o seu arquivo. */
export type Login = {
  /** Este aparelho e este `.env` têm o que é preciso? Sem isso, o botão não aparece. */
  ready: boolean;
  /** Devolve `null`, sem erro, quando a pessoa desiste. */
  signIn: (auth: Auth) => Promise<UserCredential | null>;
  /** A dona da conta prova de novo que é ela, sem trocar de conta. `false` quando desiste. */
  prove: (user: User) => Promise<boolean>;
  /** Ao sair da conta, para a próxima vez perguntar de novo qual usar. */
  forget?: () => Promise<void>;
};

/** Erro com um código de `src/lib/account.ts`, como os do Firebase. */
export class LoginError extends Error {
  constructor(readonly code: string, cause?: unknown) {
    super(code, { cause });
  }
}
