/** Contas do login com Google no celular. Só textos, para dar para testar sem o app. */

/**
 * No iPhone, o Google devolve a pessoa ao app por este endereço: o identificador do app ao contrário.
 * https://developers.google.com/identity/protocols/oauth2/native-app
 */
export const redirectOf = (clientId: string) => `${clientId.split('.').reverse().join('.')}:/oauthredirect`;

/** `challenge` é o resumo do segredo da vez (PKCE): só quem abriu a página consegue trocar o código que volta. */
export function googlePage({ clientId, state, challenge }: { clientId: string; state: string; challenge: string }): string {
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectOf(clientId),
    response_type: 'code',
    scope: 'openid email profile',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state,
    // Sempre deixa escolher a conta, mesmo com uma só conectada.
    prompt: 'select_account',
    hl: 'pt-BR',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${query}`;
}

/** O código que veio na volta, ou `null` se a pessoa tocou em Cancelar na página do Google. */
export function codeFrom(url: string, state: string): string | null {
  const query = new URLSearchParams(url.split('?')[1] ?? '');
  // Uma volta que este app não pediu.
  if (query.get('state') !== state) throw new Error('A volta do Google não é deste pedido.');
  const error = query.get('error');
  if (error === 'access_denied') return null;
  const code = query.get('code');
  if (error || !code) throw new Error(`O Google não devolveu o código: ${error}`);
  return code;
}

export const tokenRequest = ({ clientId, code, verifier }: { clientId: string; code: string; verifier: string }) =>
  new URLSearchParams({
    client_id: clientId,
    code,
    code_verifier: verifier,
    grant_type: 'authorization_code',
    redirect_uri: redirectOf(clientId),
  }).toString();

export const urlSafe = (base64: string) => base64.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

/** O que aconteceu no Android, a partir do erro da peça nativa (`GoogleSignInModule`). */
export function androidFailure(code: string | undefined, message: string | undefined) {
  // Quando o app não está cadastrado no Firebase com a assinatura certa, o Google responde como se a pessoa tivesse desistido.
  if (/reauth failed|developer console/i.test(message ?? '')) return 'google/configuracao';
  if (code === 'ERR_GOOGLE_CANCELLED') return 'desistiu';
  return code === 'ERR_GOOGLE_NO_ACCOUNT' ? 'google/sem-conta' : 'google/falhou';
}
