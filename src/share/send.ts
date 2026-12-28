import { File, Paths } from 'expo-file-system';

import type { Shot } from './render';

const MIME = { png: 'image/png', jpg: 'image/jpeg' } as const;

/** O mesmo nome grava por cima: a pasta temporária não enche de imagens. */
async function fileOf(shot: Shot, name: string): Promise<string> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(shot.bytes);
  return file.uri;
}

// As duas bibliotecas entram só na hora: um app instalado antes delas abre a tela e avisa, em vez de fechar.

/** Guarda na galeria. `false` quando a pessoa não deixou. O app pede só para salvar, nunca para ver as fotos. */
export async function saveShot(shot: Shot, name: string): Promise<boolean> {
  const { Asset, requestPermissionsAsync } = await import('expo-media-library');
  const { granted } = await requestPermissionsAsync(true);
  if (!granted) return false;
  await Asset.create(await fileOf(shot, name));
  return true;
}

/** Abre a lista de apps do próprio celular. */
export async function sendShot(shot: Shot, name: string): Promise<void> {
  const { shareAsync } = await import('expo-sharing');
  await shareAsync(await fileOf(shot, name), { mimeType: MIME[shot.type], UTI: shot.type === 'png' ? 'public.png' : 'public.jpeg', dialogTitle: 'Compartilhar treino' });
}
