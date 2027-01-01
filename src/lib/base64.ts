const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const CODE = new Uint8Array(128).fill(255);
for (let i = 0; i < LETTERS.length; i++) CODE[LETTERS.charCodeAt(i)] = i;

/**
 * Um arquivo escrito em base64, de volta aos bytes dele. Não troque por `Bytes.fromBase64String`, do Firestore: no iPhone e no Android ela
 * passa cada byte como um parâmetro de uma chamada só, e uma foto inteira não cabe. No navegador funciona, e o erro só aparece no celular.
 */
export function bytesOf(base64: string): Uint8Array {
  const text = base64.slice(base64.indexOf(',') + 1).replace(/[\s=]+/g, '');
  const bytes = new Uint8Array(Math.floor((text.length * 3) / 4));
  let at = 0;
  let held = 0;
  for (let i = 0; i < text.length; i++) {
    const code = CODE[text.charCodeAt(i)] ?? 255;
    if (code === 255) throw new Error('base64 inválido');
    held = ((held << 6) | code) & 0xffffff;
    if (i % 4) bytes[at++] = (held >> (6 - 2 * (i % 4))) & 0xff;
  }
  return bytes;
}
