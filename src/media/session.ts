import type { LocalMedia } from '@/feed/photos';
import { openOnce } from '@/lib/leave';

/** O que o editor está editando. Passa pela memória: um endereço de tela não carrega uma foto. */
export type Session = { media: LocalMedia; onDone: (media: LocalMedia) => void };
let current: Session | null = null;

export function editMedia(media: LocalMedia, onDone: Session['onDone']) {
  current = { media, onDone };
  openOnce('/editar-midia');
}
export const currentSession = () => current;
