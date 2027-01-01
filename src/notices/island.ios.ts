import { requireOptionalNativeModule } from 'expo-modules-core';

import type { IslandItem } from './plan';

/** A peça nativa fica em modules/fitmeleon-ios. Um app montado antes dela segue só com as notificações. */
const native = requireOptionalNativeModule<{ setIsland?: (list: IslandItem[]) => Promise<void>; clearIsland?: (minutes: number) => Promise<void> }>('FitmeleonIos');

/** Um de cada vez: duas trocas juntas marcariam o mesmo lembrete duas vezes. */
let turn: Promise<unknown> = Promise.resolve();
const next = (run: () => Promise<void> | undefined): Promise<void> => {
  const mine = turn.then(run);
  turn = mine.catch(() => {});
  return mine;
};

/** Marca estes lembretes na ilha e tira os que não estão na lista. Precisa do iOS 26 e do app na tela. */
export const setIsland = async (list: IslandItem[]): Promise<void> => next(() => native?.setIsland?.(list));
/** Tira os que já apareceram há pelo menos estes minutos. */
export const clearIsland = async (minutes: number): Promise<void> => next(() => native?.clearIsland?.(minutes));
