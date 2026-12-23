import { useSyncExternalStore } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/** O halter some ao rolar para baixo e volta ao rolar para cima (docs/especificacao.md, seção 5). */

let hidden = false;
/** Vazio logo depois de trocar de aba: a página pode já estar rolada, e o primeiro aviso só diz onde ela está. */
let last: number | null = null;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (next === hidden) return;
  hidden = next;
  listeners.forEach((l) => l());
}

/** Use no `onScroll` das abas. */
export function trackScroll({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }: NativeSyntheticEvent<NativeScrollEvent>) {
  const y = contentOffset.y;
  const moved = last === null ? 0 : y - last;
  if (y <= 8) set(false);
  else if (last !== null) {
    // No fim da página, o iPhone volta sozinho alguns pontos: isso não é rolar para cima.
    if (y + layoutMeasurement.height > contentSize.height - 2) set(true);
    else if (Math.abs(moved) < 6) return;
    else set(moved > 0);
  }
  last = y;
}

/** Trocar de aba mostra o halter de novo. */
export function resetScroll() {
  last = null;
  set(false);
}

export function useHiddenByScroll(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => hidden,
    () => false,
  );
}
