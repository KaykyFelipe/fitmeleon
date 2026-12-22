import { useReducedMotion } from 'react-native-reanimated';

/**
 * Só no desenvolvimento: `EXPO_PUBLIC_FORCE_MOTION=1` no .env mostra as animações mesmo com
 * "Reduzir movimento" ligado no computador. Nas versões publicadas, vale sempre a escolha da pessoa.
 */
export const FORCE_MOTION = __DEV__ && process.env.EXPO_PUBLIC_FORCE_MOTION === '1';

export function useReduceMotion(): boolean {
  const system = useReducedMotion();
  return system && !FORCE_MOTION;
}
