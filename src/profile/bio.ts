/** Regras da bio, sem interface. Testes em bio.test.ts. O tamanho também é conferido em firebase/firestore.rules. */

export const MAX_BIO = 300;
/** Contando as linhas em branco: mais que isso, o perfil viraria só bio. */
export const MAX_BIO_LINES = 8;
/** Quantas aparecem no perfil antes do "ver mais". */
export const BIO_PREVIEW_LINES = 3;

/** Enquanto a pessoa escreve: cada Enter abre uma linha, até o limite. Depois dele, o Enter vira espaço. */
export function typeBio(text: string): string {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const kept = lines.slice(0, MAX_BIO_LINES);
  const rest = lines.slice(MAX_BIO_LINES).join(' ');
  if (rest || lines.length > MAX_BIO_LINES) kept[MAX_BIO_LINES - 1] += ` ${rest}`;
  return kept.join('\n').slice(0, MAX_BIO);
}

/** Ao salvar: sem espaço sobrando e com no máximo uma linha em branco seguida. */
export const tidyBio = (text: string) =>
  text.replace(/[^\S\n]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
