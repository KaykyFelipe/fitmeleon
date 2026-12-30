/** Regras e mensagens da conta: entrar, recuperar e trocar a senha. Só contas e textos, para dar para testar sem o app. */

export const MIN_PASSWORD = 6;
/** Suspensa sem poder criar outra conta. */
export const HELD = 'app/suspensa';
/** Tempo entre um e-mail de recuperação e o próximo. */
export const RESEND_MS = 60_000;

/** Só pega erro de digitação. Quem diz se o endereço existe é o e-mail que chega, ou não. */
export const looksLikeEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

/** O que falta para a senha nova valer, ou `null` se está tudo certo. */
export function passwordProblem({ current, next, again }: { current: string; next: string; again: string }): string | null {
  if (next.length < MIN_PASSWORD) return `A senha nova precisa ter pelo menos ${MIN_PASSWORD} caracteres.`;
  if (next !== again) return 'As duas senhas novas não estão iguais.';
  if (next === current) return 'Escolha uma senha diferente da atual.';
  return null;
}

/** Onde o erro apareceu: o mesmo código do Firebase quer dizer coisas diferentes em cada tela. */
export type AccountStep = 'entrar' | 'recuperar' | 'trocar' | 'excluir';

const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'E-mail inválido.',
  'auth/email-already-in-use': 'Esse e-mail já tem conta. Volte ao início e toque em "Já tenho conta".',
  'auth/weak-password': `A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`,
  'auth/network-request-failed': 'Sem internet. Tente de novo.',
  'auth/too-many-requests': 'Muitas tentativas. Espere um pouco e tente de novo.',
  'google/sem-conta': 'Não achei uma conta Google neste celular. Adicione uma nos Ajustes do celular ou entre com e-mail e senha.',
  'google/configuracao': 'O login com o Google ainda não está liberado para esta versão do app. Entre com e-mail e senha.',
  'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Libere os pop-ups e tente de novo.',
  [HELD]: 'Uma conta usada neste celular ou com este e-mail foi suspensa e não pode criar outra.',
  'auth/user-disabled': 'Esta conta está suspensa. Fale com a gente pelo contato dos Termos de Uso.',
  'auth/requires-recent-login': 'Por segurança, saia da conta, entre de novo e volte aqui.',
  'auth/user-mismatch': 'Essa é outra conta. Escolha a que você usa no Fitmeleon.',
  'auth/user-token-expired': 'Sua sessão terminou. Entre de novo.',
};

/** O Firebase responde com um destes, conforme a proteção contra descobrir e-mails esteja ligada ou não. */
const WRONG_PASSWORD = ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'];

/** `others` são os botões sem senha que estão na tela ("o Google"): quem os usou antes pode não ter senha nenhuma. */
export function authMessage(code: string | undefined, step: AccountStep, others?: string): string {
  if (code && WRONG_PASSWORD.includes(code)) {
    if (step === 'trocar') return 'A senha atual não está certa.';
    if (step === 'excluir') return 'A senha não está certa. Nada foi apagado.';
    return others ? `E-mail ou senha incorretos. Se você já entrou com ${others}, use o mesmo botão.` : 'E-mail ou senha incorretos.';
  }
  return (code && MESSAGES[code]) || 'Não deu certo. Tente de novo.';
}

/** O código do erro, venha ele do Firebase, da Apple ou do celular. */
export const codeOf = (e: unknown) => (typeof e === 'object' && e !== null && 'code' in e && typeof e.code === 'string' ? e.code : undefined);

/** A pessoa fechou a janela do Google no navegador: não é erro. */
export const isCancelled = (code: string | undefined) => code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request';

/** Segundos até poder pedir outro e-mail. */
export function resendWait(sentAt: number | null, now: number): number {
  if (sentAt === null) return 0;
  return Math.ceil(Math.min(RESEND_MS, Math.max(0, sentAt + RESEND_MS - now)) / 1000);
}
