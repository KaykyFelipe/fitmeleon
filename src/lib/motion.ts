import { createContext, useContext } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

/**
 * Só no desenvolvimento: `EXPO_PUBLIC_FORCE_MOTION=1` no .env mostra as animações mesmo com
 * "Reduzir movimento" ligado no computador. Nas versões publicadas, vale sempre a escolha da pessoa.
 */
export const FORCE_MOTION = __DEV__ && process.env.EXPO_PUBLIC_FORCE_MOTION === '1';

/** Desliga as animações só de um pedaço da tela. A Vitrine usa para mostrar as peças sem movimento. */
export const StillContext = createContext(false);

export function useReduceMotion(): boolean {
  const system = useReducedMotion();
  const still = useContext(StillContext);
  return still || (system && !FORCE_MOTION);
}
