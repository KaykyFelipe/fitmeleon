import { randomUUID } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';

/** Guarda a foto pronta na pasta temporária do app. */
export async function writeJpeg(bytes: Uint8Array<ArrayBufferLike>): Promise<string> {
  const file = new File(Paths.cache, `foto-${randomUUID()}.jpg`);
  file.create({ overwrite: true });
  await file.write(bytes);
  return file.uri;
}

/** Arquivo que já subiu não precisa ocupar o celular. */
export function drop(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    // O sistema limpa a pasta temporária sozinho.
  }
}
