import type { Target } from './plan';

/** O toque na Ilha Dinâmica chega como endereço, muitas vezes antes de o app ter tela: espera aqui até alguém poder abrir. */
let waiting: Target | null = null;
let open: ((target: Target) => void) | null = null;

export function tapped(target: Target) {
  if (open) open(target);
  else waiting = target;
}

export function onLink(next: (target: Target) => void): () => void {
  open = next;
  if (waiting) next(waiting);
  waiting = null;
  return () => {
    if (open === next) open = null;
  };
}
export const forgetTap = () => {
  waiting = null;
};
