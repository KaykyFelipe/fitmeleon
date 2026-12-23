import { useEffect } from 'react';
import { Easing, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { TIME } from '@/theme';
import { useReduceMotion } from './motion';

/** Vai de 0 (inteiro) a 1 (recolhido) em 320 ms. Virar no meio do caminho continua de onde está; sem movimento, troca na hora. */
export function useCollapse(collapsed: boolean): SharedValue<number> {
  const reduce = useReduceMotion();
  const progress = useSharedValue(collapsed ? 1 : 0);
  useEffect(() => {
    const to = collapsed ? 1 : 0;
    progress.set(reduce ? to : withTiming(to, { duration: TIME.swap, easing: Easing.bezier(0.4, 0, 0.2, 1) }));
  }, [collapsed, progress, reduce]);
  return progress;
}
