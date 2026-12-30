import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEvent, useEventListener } from 'expo';
import type { VideoPlayer } from 'expo-video';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Tap } from '@/components/tap';
import { mute, seekTo } from '@/media/player';
import { clock } from '@/media/trim';
import { fonts, MIN_TOUCH } from '@/theme';

/** Tocar, andar pelo vídeo e tirar o som, em cima de quem postou. */
export function ClipBar({ player, seconds }: { player: VideoPlayer; seconds: number }) {
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const { muted } = useEvent(player, 'mutedChange', { muted: player.muted });
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);
  const done = useSharedValue(0);
  const wide = useSharedValue(1);
  const held = useSharedValue(false);
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (held.get()) return;
    const whole = player.duration > 0 ? player.duration : seconds;
    done.set(Math.min(1, currentTime / whole));
    setTime(Math.floor(currentTime));
  });
  useEventListener(player, 'statusChange', ({ status }) => setFailed(status === 'error'));

  // Só depois de a tela do vídeo existir.
  useEffect(() => player.play(), [player]);

  const go = (part: number) => {
    const to = part * (player.duration > 0 ? player.duration : seconds);
    seekTo(player, to);
    setTime(Math.floor(to));
  };
  const drag = Gesture.Pan()
    .minDistance(0)
    .onBegin((e) => {
      held.set(true);
      done.set(Math.max(0, Math.min(1, e.x / wide.get())));
    })
    .onUpdate((e) => done.set(Math.max(0, Math.min(1, e.x / wide.get()))))
    .onFinalize(() => {
      held.set(false);
      scheduleOnRN(go, done.get());
    });
  const bar = useAnimatedStyle(() => ({ width: `${done.get() * 100}%` }));
  if (failed) return <Text style={styles.failed}>O vídeo não abriu. Confira a internet.</Text>;
  return (
    <View style={styles.row}>
      <Tap style={styles.button} onPress={() => (isPlaying ? player.pause() : player.play())} accessibilityLabel={isPlaying ? 'Pausar o vídeo' : 'Tocar o vídeo'}>
        <MaterialCommunityIcons name={isPlaying ? 'pause' : 'play'} size={27} color="#ffffff" />
      </Tap>
      <GestureDetector gesture={drag}>
        <View style={styles.touch} onLayout={(e) => wide.set(Math.max(1, e.nativeEvent.layout.width))} accessible accessibilityRole="progressbar" accessibilityLabel="Andamento do vídeo">
          <View style={styles.track}>
            <Animated.View style={[styles.done, bar]} />
          </View>
        </View>
      </GestureDetector>
      <Text style={styles.time} maxFontSizeMultiplier={1.2}>
        {clock(time)} / {clock(seconds)}
      </Text>
      <Tap style={styles.button} onPress={() => mute(player, !muted)} accessibilityLabel={muted ? 'Ligar o som' : 'Tirar o som'}>
        <MaterialCommunityIcons name={muted ? 'volume-off' : 'volume-high'} size={22} color="#ffffff" />
      </Tap>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: -10 },
  button: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  touch: { flex: 1, height: MIN_TOUCH, justifyContent: 'center' },
  track: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255, 255, 255, 0.28)', overflow: 'hidden' },
  done: { height: 4, borderRadius: 2, backgroundColor: '#ffffff' },
  time: { fontFamily: fonts.bodyMedium, fontSize: 12.5, color: '#ffffff', fontVariant: ['tabular-nums'] },
  failed: { fontFamily: fonts.body, fontSize: 14, color: '#a4a9ae' },
});
