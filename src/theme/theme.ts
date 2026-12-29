import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Appearance, AppState, StyleSheet } from 'react-native';

import { mix, PALETTES, type Colors } from './colors';
import type { SportId } from '@/workouts/more-sports';
import { MODALITIES, MODALITY_COLORS, SPORT_COLORS, type PostType } from './modalities';

/** O que a pessoa escolheu em Configurações. `system` segue o celular e é o padrão. */
export type Appearances = 'system' | 'light' | 'dark';

export type Theme = {
  dark: boolean;
  colors: Colors;
  /** Os tipos de post com a cor do modo atual. */
  modalities: Record<PostType, { label: string; prompt: string; color: string }>;
  /** A cor de cada um dos outros esportes. */
  sports: Record<SportId, string>;
  /** Destaca uma cor do fundo, para texto: clareia no escuro, escurece no claro. */
  lift: (color: string, amount: number) => string;
  /** Miolo do tubo aceso. */
  core: (color: string) => string;
  /** Sombra: no claro ela pesa menos. */
  shadow: (alpha: number) => string;
};

function make(name: 'dark' | 'light'): Theme {
  const dark = name === 'dark';
  const modalities = Object.fromEntries(
    Object.entries(MODALITIES).map(([type, words]) => [type, { ...words, color: MODALITY_COLORS[name][type as PostType] }]),
  ) as Theme['modalities'];
  return {
    dark,
    colors: PALETTES[name],
    modalities,
    sports: SPORT_COLORS[name],
    lift: (color, amount) => (dark ? mix(color, '#ffffff', amount) : mix(color, '#000000', amount * 0.4)),
    core: (color) => mix(color, '#ffffff', dark ? 0.86 : 0.5),
    shadow: (alpha) => (dark ? `rgba(0, 0, 0, ${alpha})` : `rgba(24, 32, 44, ${Math.round(alpha * 32) / 100})`),
  };
}
/** Os dois modos ao mesmo tempo só interessam a quem os compara, como a escolha da aparência. As telas usam `useTheme`. */
export const THEMES = { dark: make('dark'), light: make('light') };

const KEY = 'fitmeleon.aparencia';
let choice: Appearances = 'system';
let current = THEMES.dark;
const listeners = new Set<() => void>();

function refresh() {
  const name = choice === 'system' ? Appearance.getColorScheme() : choice;
  const next = name === 'light' ? THEMES.light : THEMES.dark;
  if (next === current) return;
  current = next;
  listeners.forEach((l) => l());
}

// Ao sair do app, o iPhone o fotografa nos dois modos e avisa das duas trocas: só vale o que chega com ele aberto.
Appearance.addChangeListener(() => {
  if (AppState.currentState === 'active') refresh();
});
AppState.addEventListener('change', (state) => {
  if (state === 'active') refresh();
});
refresh();

const isChoice = (value: string | null): value is Appearances => value === 'system' || value === 'light' || value === 'dark';

/** Teclado, avisos do sistema e o vidro do iPhone também seguem a escolha. O navegador não tem isso. */
const tellSystem = () => Appearance.setColorScheme?.(choice === 'system' ? 'auto' : choice);

function apply(next: Appearances) {
  choice = next;
  tellSystem();
  refresh();
  listeners.forEach((l) => l());
}

/** Lê a escolha guardada neste aparelho. A abertura espera por ela, para a tela não piscar em outra cor. */
export const loadAppearance = () =>
  AsyncStorage.getItem(KEY).then(
    (saved) => {
      if (isChoice(saved) && saved !== choice) apply(saved);
    },
    () => {},
  );

export function setAppearance(next: Appearances) {
  apply(next);
  AsyncStorage.setItem(KEY, next).catch(() => {});
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** As cores do modo atual. Fora do React, dentro de um desenho do Skia e nas janelas, vale a mesma coisa. */
export const useTheme = (): Theme => useSyncExternalStore(subscribe, () => current, () => THEMES.dark);
export const useAppearance = (): Appearances => useSyncExternalStore(subscribe, () => choice, () => 'system');

type Sheet = Parameters<typeof StyleSheet.create>[0];

/** Estilos que dependem do modo. Devolve o hook que entrega os do modo atual, montados uma vez para cada um. */
export function themed<S extends Sheet>(create: (theme: Theme) => S & Sheet): () => Readonly<S> {
  const made: { dark?: Readonly<S>; light?: Readonly<S> } = {};
  const of = (theme: Theme) => (made[theme.dark ? 'dark' : 'light'] ??= StyleSheet.create<S>(create(theme)));
  return () => of(useTheme());
}
