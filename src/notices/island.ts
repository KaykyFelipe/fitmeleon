import type { IslandItem } from './plan';

/** Só o iPhone tem Ilha Dinâmica. A versão dele fica em island.ios.ts. */
export const setIsland = async (_list: IslandItem[]): Promise<void> => {};
export const clearIsland = async (_minutes: number): Promise<void> => {};
