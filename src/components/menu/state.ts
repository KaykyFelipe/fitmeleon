import { useSyncExternalStore } from 'react';
import { makeMutable, withSpring } from 'react-native-reanimated';

import { SHUT } from '@/theme';

/** Largura do menu; em celular estreito ele deixa uma beira do Início à vista. */
export const menuWidth = (screen: number) => Math.min(322, Math.round(screen * 0.82));

/** De 0 (fechado) a 1 (aberto). O dedo, no Início, também mexe nele. */
export const menuAt = makeMutable(0);

type State = {
  open: boolean;
  /** O menu só é montado quando alguém vai precisar dele. */
  wanted: boolean;
};
let state: State = { open: false, wanted: false };
const listeners = new Set<() => void>();
const set = (next: State) => {
  if (next.open === state.open && next.wanted === state.wanted) return;
  state = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** O dedo começou a puxar: o menu precisa estar pronto. */
export const wantMenu = () => set({ ...state, wanted: true });
/** Onde ele parou. A animação já foi feita por quem chamou. */
export const menuLanded = (open: boolean) => set({ open, wanted: true });

/** `still`: sem animação, para quem reduziu o movimento ou quando outra tela já cobriu o menu. */
export function moveMenu(open: boolean, still: boolean) {
  menuLanded(open);
  menuAt.set(still ? Number(open) : withSpring(Number(open), SHUT));
}

export const useMenu = (): State => useSyncExternalStore(subscribe, () => state, () => state);
