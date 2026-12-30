/** No navegador, que serve só para desenvolver, o arquivo fica na memória. */
export async function writeJpeg(bytes: Uint8Array<ArrayBufferLike>): Promise<string> {
  return URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'image/jpeg' }));
}
export function drop() {}
