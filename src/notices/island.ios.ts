import { requireOptionalNativeModule } from 'expo-modules-core';
import { AppState } from 'react-native';

import type { IslandWorkout, WorkoutTap } from '@/workouts/island';
import type { FoodTap, IslandItem } from './plan';

/** A peça nativa fica em modules/fitmeleon-ios. Um app montado antes dela segue só com as notificações. */
type Native = {
  setIsland?: (next: IslandItem[], standing: IslandItem[]) => Promise<string[]>;
  tidyIsland?: () => Promise<void>;
  setWorkout?: (workout: string | null) => Promise<void>;
  taps?: () => Promise<string>;
  dropTaps?: (list: number[]) => Promise<void>;
  addListener: (name: 'onToque', run: () => void) => { remove: () => void };
};
const native = requireOptionalNativeModule<Native>('FitmeleonIos');

/** Um de cada vez: duas trocas juntas marcariam o mesmo lembrete duas vezes. */
let turn: Promise<unknown> = Promise.resolve();
const next = <T>(run: () => Promise<T> | undefined): Promise<T | undefined> => {
  const mine = turn.then(run);
  turn = mine.catch(() => {});
  return mine;
};

/**
 * Marca `coming` na ilha e, dos que já apareceram, deixa só os de `standing`. Devolve os que ficaram marcados: esses não precisam de notificação.
 * Precisa do iOS 26 e do app na tela.
 */
export const setIsland = async (coming: IslandItem[], standing: IslandItem[]): Promise<string[]> => (await next(() => native?.setIsland?.(coming, standing))) ?? [];
/** Com duas refeições na ilha, fica só a mais nova. */
export const tidyIsland = async (): Promise<void> => next(() => native?.tidyIsland?.());

/** Põe o treino na ilha ou, sem treino, tira. Ela só aparece com o app fora da tela. */
export const setWorkout = async (workout: IslandWorkout | null): Promise<void> => next(() => native?.setWorkout?.(workout && JSON.stringify(workout)));

type Tap = WorkoutTap | FoodTap;
type Kinds = { workout: WorkoutTap; food: FoodTap };
const kindOf = (tap: Tap): keyof Kinds => ('id' in tap ? 'workout' : 'food');
/** Os que já estão sendo guardados agora: o mesmo toque não entra duas vezes. */
const busy = new Set<number>();

/**
 * Entrega os toques desta conta nos botões da ilha: os que esperavam o app abrir e os que chegam com ele acordado. Um toque só sai da fila
 * do iPhone depois de `take` terminar, com ele guardado.
 */
export function watchTaps<K extends keyof Kinds>(owner: string, kind: K, take: (taps: Kinds[K][]) => Promise<void>): () => void {
  if (!native?.taps) return () => {};
  const look = async () => {
    const all = JSON.parse(await native.taps!()) as Tap[];
    const mine = all.filter((t): t is Kinds[K] => t.owner === owner && kindOf(t) === kind && !busy.has(t.n));
    if (mine.length === 0) return;
    const numbers = mine.map((t) => t.n);
    numbers.forEach((n) => busy.add(n));
    try {
      await take(mine);
      await native.dropTaps!(numbers);
    } finally {
      numbers.forEach((n) => busy.delete(n));
    }
  };
  const run = () => void look().catch(() => {});
  const tap = native.addListener('onToque', run);
  const back = AppState.addEventListener('change', (s) => s === 'active' && run());
  run();
  return () => {
    tap.remove();
    back.remove();
  };
}
