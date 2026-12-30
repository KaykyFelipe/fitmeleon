import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEvent, useEventListener } from 'expo';
import type { VideoPlayer } from 'expo-video';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Tap } from '@/components/tap';
import { JUMP_S, jumpTo, nextRate, rateText, TALK_EDGE } from '@/feed/viewer';
import { mute, seekTo, setRate } from '@/media/player';
import { clock } from '@/media/trim';
import { fonts, MIN_TOUCH, TIME } from '@/theme';

const TOUCH = 30;
/** Altura da barra: a linha do andamento e os botões. */
export const CLIP_BAR = TOUCH + MIN_TOUCH;
/** De quanto em quanto a imagem acompanha o dedo na barra, em segundos de vídeo. */
const FOLLOW_S = 0.2;
/** Enquanto o vídeo não anda, a ordem de tocar é repetida. */
const AGAIN_MS = 250;

type Props = {
  player: VideoPlayer;
  seconds: number;
  /** 1 com o dedo na barra: o resto da tela some. */
  held: SharedValue<number>;
  /** A pessoa quer o vídeo tocando. Só os botões de pausa mudam isso. */
  wants: SharedValue<boolean>;
  /** Dois toques no lado do vídeo levaram para este segundo. */
  jump: { at: number } | null;
  /** Só no vídeo deitado: vira para ocupar a tela. */
  onTurn?: () => void;
};

/** Tocar, andar pelo vídeo, velocidade e som. Fica embaixo de tudo, como no X. */
export function ClipBar({ player, seconds, held, wants, jump, onTurn }: Props) {
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const { muted } = useEvent(player, 'mutedChange', { muted: player.muted });
  const { playbackRate } = useEvent(player, 'playbackRateChange', { playbackRate: player.playbackRate });
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);
  const done = useSharedValue(0);
  const wide = useSharedValue(1);
  const last = useSharedValue(0);
  const whole = player.duration > 0 ? player.duration : seconds;
  const mark = (at: number) => {
    done.set(Math.max(0, Math.min(1, at / whole)));
    setTime(Math.floor(at));
  };
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (held.get() === 0) mark(currentTime);
  });
  useEventListener(player, 'statusChange', ({ status }) => {
    setFailed(status === 'error');
    if (status === 'readyToPlay' && wants.get() && held.get() === 0) player.play();
  });

  // Toca assim que abre. O iPhone carrega o arquivo em segundo plano e perde a ordem dada antes disso: ela se repete até o vídeo andar.
  useEffect(() => {
    player.play();
    const timer = setInterval(() => {
      if (player.currentTime > 0 || !wants.get()) clearInterval(timer);
      else if (!player.playing) player.play();
    }, AGAIN_MS);
    return () => clearInterval(timer);
  }, [player, wants]);
  const [seen, setSeen] = useState(jump);
  if (jump !== seen) {
    setSeen(jump);
    if (jump) setTime(Math.floor(jump.at));
  }
  useEffect(() => {
    if (jump) done.set(jump.at / whole);
  }, [jump, done, whole]);

  const go = (part: number) => {
    const to = Math.min(part * whole, whole - 0.1);
    seekTo(player, to);
    setTime(Math.floor(to));
  };
  const grab = () => player.pause();
  const drop = (part: number) => {
    go(part);
    if (wants.get()) player.play();
  };
  const step = (by: number) => {
    const to = jumpTo(player.currentTime, by, whole);
    seekTo(player, to);
    mark(to);
  };
  const drag = Gesture.Pan()
    .minDistance(0)
    .onBegin((e) => {
      held.set(withTiming(1, { duration: TIME.touch }));
      done.set(Math.max(0, Math.min(1, e.x / wide.get())));
      last.set(done.get());
      scheduleOnRN(grab);
    })
    .onUpdate((e) => {
      done.set(Math.max(0, Math.min(1, e.x / wide.get())));
      if (Math.abs(done.get() - last.get()) * whole < FOLLOW_S) return;
      last.set(done.get());
      scheduleOnRN(go, done.get());
    })
    .onFinalize(() => {
      held.set(withTiming(0, { duration: TIME.fade }));
      scheduleOnRN(drop, done.get());
    });
  const bar = useAnimatedStyle(() => ({ width: `${done.get() * 100}%` }));
  const track = useAnimatedStyle(() => ({ height: 3 + 5 * held.get() }));
  const big = useAnimatedStyle(() => ({ opacity: held.get() }));
  const rest = useAnimatedStyle(() => ({ opacity: 1 - 0.7 * held.get() }));
  if (failed) return <Text style={styles.failed}>O vídeo não abriu. Confira a internet.</Text>;
  return (
    <View>
      <Animated.View style={[styles.big, big]} aria-hidden>
        <Text style={styles.bigText} maxFontSizeMultiplier={1.2}>
          {clock(time)} / {clock(whole)}
        </Text>
      </Animated.View>
      <GestureDetector gesture={drag}>
        <View
          style={styles.touch}
          onLayout={(e) => wide.set(Math.max(1, e.nativeEvent.layout.width))}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Andamento do vídeo"
          accessibilityValue={{ text: `${clock(time)} de ${clock(whole)}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? JUMP_S : -JUMP_S)}>
          <Animated.View style={[styles.track, track]}>
            <Animated.View style={[styles.done, bar]} />
          </Animated.View>
        </View>
      </GestureDetector>
      <Animated.View style={[styles.row, rest]}>
        <Tap
          style={styles.button}
          onPress={() => {
            wants.set(!isPlaying);
            if (isPlaying) player.pause();
            else player.play();
          }}
          accessibilityLabel={isPlaying ? 'Pausar o vídeo' : 'Tocar o vídeo'}>
          <MaterialCommunityIcons name={isPlaying ? 'pause' : 'play'} size={27} color="#ffffff" />
        </Tap>
        <Text style={styles.time} maxFontSizeMultiplier={1.2} accessibilityLabel={`Faltam ${clock(whole - time)}`}>
          -{clock(whole - time)}
        </Text>
        <Tap style={[styles.button, styles.rate]} onPress={() => setRate(player, nextRate(playbackRate))} accessibilityLabel={`Velocidade ${rateText(playbackRate)}`} accessibilityHint="Muda a velocidade do vídeo">
          <Text style={styles.rateText} maxFontSizeMultiplier={1.2}>
            {rateText(playbackRate)}
          </Text>
        </Tap>
        <Tap style={styles.button} onPress={() => mute(player, !muted)} accessibilityLabel={muted ? 'Ligar o som' : 'Tirar o som'}>
          <MaterialCommunityIcons name={muted ? 'volume-off' : 'volume-high'} size={22} color="#ffffff" />
        </Tap>
        {onTurn && (
          <Tap style={styles.button} onPress={onTurn} accessibilityLabel="Deitar o vídeo">
            <MaterialCommunityIcons name="arrow-expand" size={21} color="#ffffff" />
          </Tap>
        )}
      </Animated.View>
    </View>
  );
}

/** Com o post aberto embaixo, sobram o som e a pausa, ao lado do vídeo encolhido. */
export function ClipDots({ player, wants, up, typing }: Pick<Props, 'player' | 'wants'> & { up: SharedValue<number>; typing: SharedValue<number> }) {
  const { height } = useWindowDimensions();
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const { muted } = useEvent(player, 'mutedChange', { muted: player.muted });
  const place = useAnimatedStyle(() => ({ opacity: up.get(), top: height * (TALK_EDGE.calm + (TALK_EDGE.typing - TALK_EDGE.calm) * typing.get()) - MIN_TOUCH - 12 }));
  return (
    <Animated.View style={[styles.dots, place]}>
      <Tap style={styles.dot} onPress={() => mute(player, !muted)} accessibilityLabel={muted ? 'Ligar o som' : 'Tirar o som'}>
        <MaterialCommunityIcons name={muted ? 'volume-off' : 'volume-high'} size={20} color="#ffffff" />
      </Tap>
      <Tap
        style={styles.dot}
        onPress={() => {
          wants.set(!isPlaying);
          if (isPlaying) player.pause();
          else player.play();
        }}
        accessibilityLabel={isPlaying ? 'Pausar o vídeo' : 'Tocar o vídeo'}>
        <MaterialCommunityIcons name={isPlaying ? 'pause' : 'play'} size={23} color="#ffffff" />
      </Tap>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dots: { position: 'absolute', right: 12, flexDirection: 'row', gap: 8 },
  dot: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1b1c1f' },
  row: { flexDirection: 'row', alignItems: 'center', height: MIN_TOUCH, paddingHorizontal: 6 },
  button: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  rate: { width: 56 },
  rateText: { fontFamily: fonts.bodySemiBold, fontSize: 15.5, color: '#ffffff', fontVariant: ['tabular-nums'] },
  touch: { height: TOUCH, justifyContent: 'center' },
  track: { backgroundColor: 'rgba(255, 255, 255, 0.28)', overflow: 'hidden' },
  done: { height: '100%', backgroundColor: '#ffffff' },
  time: { flex: 1, marginLeft: 4, fontFamily: fonts.bodyMedium, fontSize: 13, color: '#a4a9ae', fontVariant: ['tabular-nums'] },
  big: { position: 'absolute', left: 0, right: 0, bottom: CLIP_BAR + 18, alignItems: 'center', pointerEvents: 'none' },
  bigText: { fontFamily: fonts.bodySemiBold, fontSize: 20, color: '#ffffff', fontVariant: ['tabular-nums'], textShadowColor: 'rgba(0, 0, 0, 0.6)', textShadowRadius: 8 },
  failed: { height: CLIP_BAR, paddingHorizontal: 16, paddingTop: 20, fontFamily: fonts.body, fontSize: 14, color: '#a4a9ae' },
});
