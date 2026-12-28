import type { Shot } from './render';

/** No navegador, que serve só para desenvolver, as duas ações baixam a imagem. */
export async function saveShot(shot: Shot, name: string): Promise<boolean> {
  const url = URL.createObjectURL(new Blob([new Uint8Array(shot.bytes)], { type: shot.type === 'png' ? 'image/png' : 'image/jpeg' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
  return true;
}

export async function sendShot(shot: Shot, name: string): Promise<void> {
  await saveShot(shot, name);
}
