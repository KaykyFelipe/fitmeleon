import { useSyncExternalStore } from 'react';

/** Post que acabou de sair do Novo post: o Início passa a linha de luz uma vez e mostra ele primeiro. */
let id: string | null = null;
const listeners = new Set<() => void>();

export function setJustPosted(next: string | null) {
  id = next;
  listeners.forEach((l) => l());
}

export const useJustPosted = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => id,
    () => null,
  );
