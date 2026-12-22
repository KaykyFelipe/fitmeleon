import { useEffect } from 'react';
import { Easing, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { ignite, TIME } from '@/theme';

/** Brilho de 0 (vidro apagado) a 1 (aceso). Liga com uma falha rápida e apaga direto. */
export function useLight(on: boolean, delay = 0): SharedValue<number> {
  const reduce = useReduceMotion();
  const light = useSharedValue(on && reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) light.set(on ? 1 : 0);
    else light.set(on ? withDelay(delay, ignite()) : withTiming(0, { duration: TIME.fade }));
  }, [delay, light, on, reduce]);
  return light;
}

/** Valor que anda até `to`: quanto do tubo tem gás, quanto do recipiente tem líquido. */
export function useFlow(to: number, delay = 0, duration: number = TIME.trace): SharedValue<number> {
  const reduce = useReduceMotion();
  const value = useSharedValue(reduce ? to : 0);
  useEffect(() => {
    value.set(reduce ? to : withDelay(delay, withTiming(to, { duration, easing: Easing.inOut(Easing.cubic) })));
  }, [delay, duration, reduce, to, value]);
  return value;
}
