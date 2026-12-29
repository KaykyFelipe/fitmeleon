/** Segredo de uma vez só: quem intercepta a volta do login não consegue usá-la. Importa na hora, porque um app antigo no iPhone não tem a peça. */
export async function secretOfTheTime() {
  const { CryptoDigestAlgorithm, CryptoEncoding, digestStringAsync, randomUUID } = await import('expo-crypto');
  const secret = randomUUID() + randomUUID();
  return {
    secret,
    hash: (as: 'hex' | 'base64') => digestStringAsync(CryptoDigestAlgorithm.SHA256, secret, { encoding: as === 'hex' ? CryptoEncoding.HEX : CryptoEncoding.BASE64 }),
  };
}
