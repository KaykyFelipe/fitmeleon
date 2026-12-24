import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { BODY_TURN } from '@/workouts/body-art';
import { BODY_RATIO } from '@/workouts/body-touch';
import type { Muscle, Side } from '@/workouts/muscles';
import { BodyMap, type BodyColors } from '../body-map';

const LAST = BODY_TURN.frames - 1;
const TURN_MS = 460;

type Props = {
  side: Side;
  height: number;
  /** Largura em que o dedo pode girar. */
  width: number;
  colored: BodyColors;
  onSide: (side: Side) => void;
  onPress: (muscle: Muscle) => void;
  /** Nomes e linhas do lado que está à vista. Somem enquanto o corpo gira. */
  children: ReactNode;
};

/** O manequim que vira: arrastar para o lado gira, soltar assenta de frente ou de costas. */
export function SpinBody({ side, height, width, colored, onSide, onPress, children }: Props) {
  const reduce = useReduceMotion();
  const wide = Math.round(height * BODY_RATIO);
  const turn = useSharedValue(side === 'front' ? 0 : 1);
  const start = useSharedValue(0);
  const held = useSharedValue(false);
  /** Parado de um lado: aí valem os músculos acesos e os nomes. */
  const [still, setStill] = useState(true);
  const [seen, setSeen] = useState(side);

  // Quem manda é o lado pedido: pelos botões ou pelo dedo que soltou.
  if (seen !== side) {
    setSeen(side);
    setStill(reduce);
  }
  useAnimatedReaction(
    () => side,
    (to, before) => {
      if (to === before || before === null) return;
      const end = to === 'front' ? 0 : 1;
      if (reduce) turn.set(end);
      else turn.set(withTiming(end, { duration: TURN_MS, easing: Easing.inOut(Easing.cubic) }, (done) => done && scheduleOnRN(setStill, true)));
    },
    [side, reduce],
  );

  const settle = (to: Side) => {
    haptic.select();
    if (to === side) {
      turn.set(withTiming(to === 'front' ? 0 : 1, { duration: 200 }, (done) => done && scheduleOnRN(setStill, true)));
    } else onSide(to);
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onStart(() => {
      held.set(true);
      start.set(turn.get());
      scheduleOnRN(setStill, false);
    })
    .onUpdate((e) => {
      const way = start.get() < 0.5 ? 1 : -1;
      turn.set(Math.max(0, Math.min(1, start.get() + (way * Math.abs(e.translationX)) / (width * 0.6))));
    })
    .onFinalize((e) => {
      if (!held.get()) return;
      held.set(false);
      const far = Math.abs(e.velocityX) > 500 ? (start.get() < 0.5 ? 1 : 0) : turn.get();
      scheduleOnRN(settle, far > 0.5 ? 'back' : 'front');
    });

  const frame = useAnimatedStyle(() => {
    const at = Math.round(turn.get() * LAST);
    return { transform: [{ translateX: -(at % BODY_TURN.columns) * wide }, { translateY: -Math.floor(at / BODY_TURN.columns) * height }] };
  });
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <View style={[styles.stage, { width, height }]} collapsable={false}>
        <View style={[styles.window, { width: wide, height, opacity: still ? 0 : 1 }]}>
          <Animated.View style={[{ width: wide * BODY_TURN.columns, height: height * BODY_TURN.rows }, frame]}>
            <Image source={BODY_TURN.source} style={StyleSheet.absoluteFill} contentFit="fill" allowDownscaling={false} />
          </Animated.View>
        </View>
        {still && <BodyMap side={side} height={height} colored={colored} onPress={onPress} />}
        {still && children}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center' },
  window: { position: 'absolute', top: 0, overflow: 'hidden' },
});
