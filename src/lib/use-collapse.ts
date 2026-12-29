import { useEffect } from 'react';
import { useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';

import { FOLD } from '@/theme';
import { useReduceMotion } from './motion';

/** Vai de 0 (inteiro) a 1 (recolhido) em uma mola de meio segundo, e passa um pouco dos dois. Virar no meio do caminho continua de onde está; sem movimento, troca na hora. */
export function useCollapse(collapsed: boolean): SharedValue<number> {
  const reduce = useReduceMotion();
  const progress = useSharedValue(collapsed ? 1 : 0);
  useEffect(() => {
    const to = collapsed ? 1 : 0;
    progress.set(reduce ? to : withSpring(to, FOLD));
  }, [collapsed, progress, reduce]);
  return progress;
}
