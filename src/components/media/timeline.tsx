import { Image } from 'expo-image';
import type { VideoPlayer } from 'expo-video';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Size } from '@/media/crop';
import { framesAt, type Frame } from '@/media/frames';
import { moveBoth, moveEnd, moveStart, scrollStrip, spanOf, type Strip, type Trim } from '@/media/trim';
import { DARK } from './bar';

const TALL = 52;
const GRIP = 14;
const GRAB = 24;
/** Quantos quadros pede de cada vez: a faixa vai se enchendo. */
const LOT = 5;
const MOST = 80;

type Props = {
  player: VideoPlayer;
  duration: number;
  size: Size;
  width: number;
  strip: SharedValue<Strip>;
  /** O segundo que está na tela. */
  head: SharedValue<number>;
  /** `trim`: as pontas mudam o trecho. `cover`: o dedo escolhe um segundo dentro dele. */
  mode: 'trim' | 'cover';
  onSeek: (time: number) => void;
  onHold: () => void;
  onTrim: (trim: Trim) => void;
};

/** A faixa do vídeo, com os quadros, as duas pontas e onde ele está tocando. */
export function Timeline({ player, duration, size, width, strip, head, mode, onSeek, onHold, onTrim }: Props) {
  const span = spanOf(duration);
  const px = width / span;
  const long = duration * px;
  const wide = Math.max(26, (TALL * size.width) / size.height);
  const count = Math.max(1, Math.min(MOST, Math.ceil(long / wide)));
  const [frames, setFrames] = useState<Frame[]>([]);
  useEffect(() => {
    let on = true;
    void (async () => {
      const times = Array.from({ length: count }, (_, i) => ((i + 0.5) * duration) / count);
      for (let i = 0; i < count && on; i += LOT) {
        const got = await framesAt(player, times.slice(i, i + LOT), 160).catch(() => []);
        if (got.length === 0) return;
        if (on) setFrames((all) => [...all.slice(0, i), ...got]);
      }
    })();
    return () => {
      on = false;
    };
  }, [count, duration, player]);

  const grip = useSharedValue<'start' | 'end' | 'both' | 'scroll' | 'head'>('scroll');
  const past = useSharedValue(0);
  const seekTo = (time: number) => {
    'worklet';
    const s = strip.get();
    const to = Math.max(s.start, Math.min(s.end - 0.05, time));
    head.set(to);
    scheduleOnRN(onSeek, to);
  };
  const drag = Gesture.Pan()
    .minDistance(1)
    .onBegin((e) => {
      const s = strip.get();
      const a = (s.start - s.from) * px;
      const b = (s.end - s.from) * px;
      past.set(0);
      // As pontas ganham do meio; num trecho estreito, vale a mais perto.
      const toA = Math.abs(e.x - a);
      const toB = Math.abs(e.x - b);
      if (mode === 'cover') grip.set('head');
      else if (Math.min(toA, toB) < GRAB) grip.set(toA <= toB ? 'start' : 'end');
      else grip.set(e.x > a && e.x < b && s.end - s.start < duration - 0.05 ? 'both' : 'scroll');
      if (mode === 'cover') seekTo(s.from + e.x / px);
    })
    .onStart(() => scheduleOnRN(onHold))
    .onUpdate((e) => {
      const by = (e.translationX - past.get()) / px;
      past.set(e.translationX);
      const s = strip.get();
      if (grip.get() === 'head') return seekTo(s.from + e.x / px);
      if (grip.get() === 'scroll') return strip.set(scrollStrip(s, -by, duration, span));
      const next = grip.get() === 'start' ? moveStart(s, by, duration, span) : grip.get() === 'end' ? moveEnd(s, by, duration, span) : moveBoth(s, by, duration, span);
      strip.set(next);
      const show = grip.get() === 'end' ? next.end - 0.05 : next.start;
      head.set(show);
      scheduleOnRN(onSeek, show);
    })
    .onEnd(() => {
      if (grip.get() !== 'scroll' && grip.get() !== 'head') scheduleOnRN(onTrim, { start: strip.get().start, end: strip.get().end });
    });

  const row = useAnimatedStyle(() => ({ transform: [{ translateX: -strip.get().from * px }] }));
  const before = useAnimatedStyle(() => ({ width: Math.max(0, (strip.get().start - strip.get().from) * px) }));
  const after = useAnimatedStyle(() => ({ width: Math.max(0, width - (strip.get().end - strip.get().from) * px) }));
  const frame = useAnimatedStyle(() => ({ left: (strip.get().start - strip.get().from) * px - GRIP, width: (strip.get().end - strip.get().start) * px + GRIP * 2 }));
  const needle = useAnimatedStyle(() => ({ transform: [{ translateX: (head.get() - strip.get().from) * px - 1.5 }] }));
  const trims = mode === 'trim';
  return (
    <GestureDetector gesture={drag}>
      <View style={[styles.box, { width }]} accessible accessibilityRole="adjustable" accessibilityLabel={trims ? 'Trecho do vídeo' : 'Quadro da capa'}>
        <View style={styles.film}>
          <Animated.View style={[styles.row, { width: long }, row]}>
            {Array.from({ length: count }, (_, i) => (
              <Image key={i} source={frames[i]} style={styles.frame} contentFit="cover" transition={120} />
            ))}
          </Animated.View>
          <Animated.View style={[styles.shade, styles.left, before]} />
          <Animated.View style={[styles.shade, styles.right, after]} />
        </View>
        {trims && (
          <Animated.View style={[styles.window, frame]}>
            <View style={[styles.grip, styles.gripLeft]}>
              <View style={styles.notch} />
            </View>
            <View style={styles.flex} />
            <View style={[styles.grip, styles.gripRight]}>
              <View style={styles.notch} />
            </View>
          </Animated.View>
        )}
        <Animated.View style={[styles.needle, needle]} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  box: { height: TALL + 12, justifyContent: 'center' },
  film: { height: TALL, overflow: 'hidden', borderRadius: 6, backgroundColor: DARK.card },
  row: { position: 'absolute', left: 0, top: 0, bottom: 0, flexDirection: 'row' },
  frame: { flex: 1, height: TALL },
  shade: { position: 'absolute', top: 0, bottom: 0, backgroundColor: 'rgba(11, 12, 13, 0.72)' },
  left: { left: 0 },
  right: { right: 0 },
  window: { position: 'absolute', top: 3, bottom: 3, flexDirection: 'row', borderTopWidth: 3, borderBottomWidth: 3, borderColor: DARK.action, borderRadius: 9 },
  grip: { width: GRIP, marginVertical: -3, alignItems: 'center', justifyContent: 'center', backgroundColor: DARK.action },
  gripLeft: { borderTopLeftRadius: 9, borderBottomLeftRadius: 9 },
  gripRight: { borderTopRightRadius: 9, borderBottomRightRadius: 9 },
  notch: { width: 2.5, height: 18, borderRadius: 2, backgroundColor: 'rgba(11, 12, 13, 0.55)' },
  needle: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, borderRadius: 2, backgroundColor: '#ffffff', boxShadow: '0 0 4px rgba(0, 0, 0, 0.6)' },
});
