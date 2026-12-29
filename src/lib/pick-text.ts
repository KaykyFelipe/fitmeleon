import { File } from 'expo-file-system';

/** Maior que isto não é um arquivo de treinos, e só travaria o app. */
export const MAX_BYTES = 30_000_000;

/** Abre os arquivos do celular e devolve o texto do escolhido. `null` se a pessoa desistiu. Alguns celulares não sabem que CSV é texto: a escolha fica livre. */
export async function pickText(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['*/*'] });
  if (picked.canceled) return null;
  if ((picked.result.size ?? 0) > MAX_BYTES) return '';
  return picked.result.text();
}
