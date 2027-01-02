import type { IslandWorkout, WorkoutTap } from '@/workouts/island';
import type { FoodTap, IslandItem } from './plan';

/** Só o iPhone tem Ilha Dinâmica. A versão dele fica em island.ios.ts. */
export const setIsland = async (_coming: IslandItem[], _standing: IslandItem[]): Promise<string[]> => [];
export const tidyIsland = async (): Promise<void> => {};
export const setWorkout = async (_workout: IslandWorkout | null): Promise<void> => {};
type Kinds = { workout: WorkoutTap; food: FoodTap };
export const watchTaps = <K extends keyof Kinds>(_owner: string, _kind: K, _take: (taps: Kinds[K][]) => Promise<void>): (() => void) => () => {};
