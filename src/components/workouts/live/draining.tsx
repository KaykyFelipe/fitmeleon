import { useEffect } from 'react';
import { AppState, StyleSheet } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import type { LiveSession } from '@/workouts/live';

/** Quanto leva para acertar o lugar depois de tirar ou pôr segundos. */
const FIX_MS = 200;

/**
 * O que falta do descanso: uma cor que recua até acabar. É uma animação só, do começo ao fim, e encolhe por escala:
 * mudar a largura faria o Android calcular a tabela inteira do treino a cada quadro.
 */
export function Draining({ rest: { endsAt, total, left }, color }: { rest: NonNullable<LiveSession['rest']>; color: string }) {
  const reduce = useReduceMotion();
  const share = useSharedValue(-1);
  useEffect(() => {
    const flow = () => {
      const ms = left ?? Math.max(0, endsAt - Date.now());
      const now = Math.min(1, ms / 1000 / total);
      if (reduce) return share.set(now);
      if (share.get() < 0) share.set(now);
      const fix = withTiming(now, { duration: FIX_MS });
      // Pausado, ele para onde está.
      share.set(typeof left === 'number' ? fix : withSequence(fix, withTiming(0, { duration: Math.max(0, ms - FIX_MS), easing: Easing.linear })));
    };
    flow();
    // Com o celular dormindo a animação não anda, e o descanso sim: ao voltar, ela se acerta.
    const back = AppState.addEventListener('change', (state) => state === 'active' && flow());
    const timer = reduce ? setInterval(flow, 1000) : undefined;
    return () => {
      back.remove();
      clearInterval(timer);
      cancelAnimation(share);
    };
  }, [endsAt, left, reduce, share, total]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0, share.get()) }] }));
  return <Animated.View style={[styles.fill, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({ fill: { ...StyleSheet.absoluteFill, transformOrigin: 'left' } });
