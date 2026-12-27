import { Platform, useWindowDimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useReduceMotion } from '@/lib/motion';
import { landOn, pageAt } from '@/lib/pager';
import { SHUT, TIME } from '@/theme';

/** Quanto o dedo anda para o lado até o gesto ser das páginas, e não da lista ou de um toque. */
const SLACK = 14;
/** No navegador, a lista toma para si qualquer movimento de 10 pontos: o gesto precisa chegar antes. */
const SIDE = Platform.OS === 'web' ? 8 : SLACK;

/** Páginas lado a lado que andam com o dedo. `onLand` diz em qual elas pararam. */
export function usePages(count: number, onLand: (index: number) => void) {
  const { width } = useWindowDimensions();
  const reduce = useReduceMotion();
  /** 0 é a primeira página, 1 a segunda, 0,5 o meio do caminho. */
  const position = useSharedValue(0);
  const from = useSharedValue(0);
  /** O que o dedo já tinha andado quando o gesto começou: descontado, a página não dá um salto. */
  const slack = useSharedValue(0);

  const gesture = Gesture.Pan()
    .activeOffsetX([-SIDE, SIDE])
    .failOffsetY([-SLACK, SLACK])
    .onStart((e) => {
      from.set(position.get());
      slack.set(e.translationX);
    })
    .onUpdate((e) => position.set(pageAt(from.get(), e.translationX - slack.get(), width, count)))
    .onEnd((e, done) => {
      const to = landOn(from.get(), position.get(), done ? e.velocityX : 0, count);
      position.set(reduce ? to : withSpring(to, { ...SHUT, velocity: -e.velocityX / width }));
      scheduleOnRN(onLand, to);
    });

  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -position.get() * width }] }), [width]);

  return {
    gesture,
    position,
    slide,
    width,
    /** Vai até uma página sem o dedo. */
    go: (index: number, still = false) => position.set(still || reduce ? index : withTiming(index, { duration: TIME.swap, easing: Easing.out(Easing.cubic) })),
  };
}
