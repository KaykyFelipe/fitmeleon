import { useEffect, useRef } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { TIME } from '@/theme';
import { CARD_RADIUS } from './sport-face';

/** Lugar do cartão tocado, na janela. */
export type Rect = { x: number; y: number; width: number; height: number };

type BloomProps = {
  color: string;
  from: Rect;
  /** A tela do esporte já está montada embaixo. */
  ready: boolean;
  /** Já dá para montar a tela do esporte. */
  onStart: () => void;
  onEnd: () => void;
};

/**
 * O cartão tocado cresce até tomar a tela, e a cor dele se desfaz sobre a tela do esporte. Ele começa antes de ela ser montada:
 * em celular lento, o toque responde na hora e a cor cobre a espera. Cresce por escala, porque mudar `width` e `height` a cada
 * quadro faria o Android calcular a tela inteira de novo.
 */
export function Bloom({ color, from, ready, onStart, onEnd }: BloomProps) {
  const { width, height } = useWindowDimensions();
  const grown = useSharedValue(0);
  const faded = useSharedValue(0);
  const born = useRef(0);
  useEffect(() => {
    born.current = Date.now();
    grown.set(withTiming(1, { duration: TIME.swap * 0.6, easing: Easing.out(Easing.cubic) }));
    const frame = requestAnimationFrame(onStart);
    return () => cancelAnimationFrame(frame);
  }, [grown, onStart]);
  useEffect(() => {
    if (!ready) return;
    // Um quadro depois, a tela do esporte já está desenhada. No celular rápido, a cor ainda espera o meio do crescimento.
    requestAnimationFrame(() => {
      const wait = Math.max(0, TIME.swap / 2 - (Date.now() - born.current));
      faded.set(
        withDelay(
          wait,
          withTiming(1, { duration: TIME.swap / 2, easing: Easing.linear }, (finished) => {
            if (finished) scheduleOnRN(onEnd);
          }),
        ),
      );
    });
  }, [faded, onEnd, ready]);
  const style = useAnimatedStyle(() => {
    const k = grown.get();
    const scaleX = 1 + (width / from.width - 1) * k;
    const scaleY = 1 + (height / from.height - 1) * k;
    return {
      borderRadius: (CARD_RADIUS * (1 - k)) / Math.sqrt(scaleX * scaleY),
      opacity: 1 - faded.get(),
      transform: [{ translateX: (width / 2 - from.x - from.width / 2) * k }, { translateY: (height / 2 - from.y - from.height / 2) * k }, { scaleX }, { scaleY }],
    };
  });
  return <Animated.View style={[styles.bloom, { left: from.x, top: from.y, width: from.width, height: from.height, backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({ bloom: { position: 'absolute', pointerEvents: 'none' } });
