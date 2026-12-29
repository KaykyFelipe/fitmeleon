import { useSyncExternalStore } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { nextTrack, START } from '@/lib/scroll-direction';

/**
 * A navegação cede espaço ao rolar para baixo e volta ao rolar para cima (docs/especificacao.md, seção 5).
 * No Início, o cabeçalho e a barra se recolhem; nas outras abas, só o botão de Novo post some.
 */
function createTracker() {
  let track = START;
  const listeners = new Set<() => void>();
  return {
    set(next: typeof track) {
      const changed = next.hidden !== track.hidden;
      track = next;
      if (changed) listeners.forEach((l) => l());
    },
    get: () => track,
    hidden: () => track.hidden,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
type Tracker = ReturnType<typeof createTracker>;

const home = createTracker();
const others = createTracker();

/** Conta a rolagem do feed do Início: `y` é onde ela está e `max`, até onde ela vai. */
export const trackHomeScroll = (y: number, max: number) => home.set(nextTrack(home.get(), y, max));
/** Use no `onScroll` das outras abas. */
export const trackScroll = ({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }: NativeSyntheticEvent<NativeScrollEvent>) =>
  others.set(nextTrack(others.get(), contentOffset.y, contentSize.height - layoutMeasurement.height));

/** Trocar de aba mostra tudo de novo. A página nova pode já estar rolada: o primeiro aviso dela só diz onde ela está. */
export function resetScroll() {
  home.set(START);
  others.set(START);
}

const useTracker = (tracker: Tracker): boolean => useSyncExternalStore(tracker.subscribe, tracker.hidden, () => false);

/** Verdadeiro com o Início recolhido: só ele e o Novo post na tela. */
export const useHomeCompact = (): boolean => useTracker(home);
/** Verdadeiro enquanto a página desce, fora do Início. */
export const useHiddenByScroll = (): boolean => useTracker(others);

const topListeners = new Set<() => void>();
/** Tocar na casa com a barra encolhida: quem mostra a página volta ao topo dela. */
export const goHomeTop = () => topListeners.forEach((l) => l());
export function onHomeTop(listener: () => void) {
  topListeners.add(listener);
  return () => void topListeners.delete(listener);
}
