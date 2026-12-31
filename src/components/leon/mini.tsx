import { Canvas, createPicture, Picture, type SkPicture } from '@shopify/react-native-skia';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

import { newKit, type Kit } from '@/leon/brushes';
import { drawScene } from '@/leon/draw';
import { advance, finish, newLeon, perform, type Cue, type Leon } from '@/leon/engine';
import { useReduceMotion } from '@/lib/motion';
import { useTheme } from '@/theme';

/** Até 60 quadros por segundo. */
const FRAME = 1000 / 70;

/**
 * O Leon parado em um canto da tela, vivo mas sem passear: um desenho pequeno, que só gasta bateria com a tela aberta.
 * Trocar `mood` faz ele agir de novo.
 */
export function LeonMini({ size, mood, cues }: { size: number; mood: string; cues: Cue[] }) {
  const reduce = useReduceMotion();
  const { dark } = useTheme();
  const focused = useIsFocused();
  const [empty] = useState<SkPicture>(() => createPicture(() => {}));
  const picture = useSharedValue(empty);
  const leon = useSharedValue<Leon | null>(null);
  const kit = useSharedValue<Kit | null>(null);
  const wait = useSharedValue(0);
  const [width, height] = [size * 1.7, size * 1.6];

  const show = () => {
    'worklet';
    const [l, brushes] = [leon.get(), kit.get()];
    if (l && brushes) picture.set(createPicture((canvas) => drawScene(canvas, brushes, l, dark)));
  };
  const clock = useFrameCallback(({ timeSincePreviousFrame }) => {
    const l = leon.get();
    if (!l) return;
    const spent = wait.get() + (timeSincePreviousFrame ?? 0);
    wait.set(spent);
    if (spent < FRAME) return;
    wait.set(0);
    advance(l, spent / 1000);
    show();
  }, false);
  useEffect(() => {
    clock.setActive(focused && !reduce);
  }, [clock, focused, reduce]);

  const script = useRef(cues);
  useEffect(() => {
    script.current = cues;
  });
  useEffect(() => {
    const todo = script.current;
    const place = { x: width / 2, y: height * 0.92, size };
    scheduleOnUI(() => {
      'worklet';
      if (!leon.get()) {
        leon.set(newLeon());
        kit.set(newKit());
      }
      const l = leon.get()!;
      perform(l, [{ do: 'put', to: place }, ...todo], true);
      if (!reduce) return;
      finish(l);
      show();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mood, size, dark, reduce]);

  return (
    <Canvas style={{ width, height, pointerEvents: 'none' }} aria-hidden>
      <Picture picture={picture} />
    </Canvas>
  );
}
