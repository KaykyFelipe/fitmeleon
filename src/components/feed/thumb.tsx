import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { useEffect, useEffectEvent, useRef, type ComponentRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { clock } from '@/media/trim';
import { fonts, TIME } from '@/theme';
import type { Frame } from '@/components/hold/lift';

export type Picture = { url: string; width: number; height: number; video?: { durationS: number } };
export type Tapped = (run?: () => void) => (() => void) | undefined;

type ThumbProps = {
  url: string;
  /** Antes de saber a largura do post, elas dividem o quadro. */
  width: number | undefined;
  label: string;
  /** Só no vídeo: quanto ele dura. */
  seconds?: number;
  /** Cópia de uma foto que já está na tela: aparece pronta, sem clarear. */
  still: boolean;
  away: boolean;
  /** Canto próprio, na fileira. */
  radius?: number;
  /** Longe da tela, ela guarda o lugar e não baixa. */
  asleep?: boolean;
  /** Onde ela ficou depois de a pessoa passar as fotos na tela inteira: é para lá que ela volta. */
  onMoved?: (at: Frame) => void;
  /** Descarta o toque de quem segurou e soltou. */
  tapped?: Tapped;
  onOpen: (from: Frame) => void;
};

/** Uma foto do post. Tocar abre ela, e não o post. Quem cuida de segurar é `Held`. */
export function Thumb({ url, width, label, seconds, still, away, radius = 0, asleep = false, tapped = (run) => run, onOpen, onMoved }: ThumbProps) {
  const reduce = useReduceMotion();
  const box = useRef<ComponentRef<typeof View>>(null);
  const press = useSharedValue(0);
  const sink = useAnimatedStyle(() => ({ transform: [{ scale: 1 - press.get() * 0.04 }] }));
  const open = () =>
    box.current?.measureInWindow((x, y, width, height) => {
      haptic.tap();
      press.set(0);
      onOpen({ x, y, width, height });
    });
  const moved = useEffectEvent((at: Frame) => onMoved?.(at));
  useEffect(() => {
    if (!away) return;
    // A fileira pode ter andado agora: espera ela parar no lugar.
    const timer = setTimeout(() => box.current?.measureInWindow((x, y, width, height) => width > 0 && moved({ x, y, width, height })), 80);
    return () => clearTimeout(timer);
  }, [away]);
  return (
    <View ref={box} style={[width === undefined ? styles.fill : { width }, radius > 0 && { borderRadius: radius, overflow: 'hidden' }]} collapsable={false}>
      <Pressable
        style={styles.fill}
        onPress={() => tapped(open)?.()}
        onPressIn={() => !reduce && press.set(withTiming(1, { duration: TIME.touch }))}
        onPressOut={() => press.set(withTiming(0, { duration: TIME.fade }))}
        accessibilityRole="imagebutton"
        accessibilityLabel={label}
        accessibilityHint={seconds === undefined ? 'Abre a foto na tela inteira' : 'Toca o vídeo na tela inteira'}>
        <Animated.View style={[styles.fill, sink, away && styles.away]}>
          {!asleep && <Image source={url} style={styles.fill} contentFit="cover" transition={still ? 0 : 200} cachePolicy="memory-disk" />}
          {seconds !== undefined && (
            <View style={styles.video}>
              <View style={styles.play}>
                <MaterialCommunityIcons name="play" size={30} color="#ffffff" />
              </View>
              <Text style={styles.time} maxFontSizeMultiplier={1.2}>
                {clock(seconds)}
              </Text>
            </View>
          )}
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  away: { opacity: 0 },
  video: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  play: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11, 12, 13, 0.62)' },
  time: {
    position: 'absolute', right: 8, bottom: 8, height: 22, paddingHorizontal: 7, borderRadius: 11, overflow: 'hidden', backgroundColor: 'rgba(11, 12, 13, 0.7)',
    fontFamily: fonts.bodySemiBold, fontSize: 12, lineHeight: 22, color: '#ffffff', fontVariant: ['tabular-nums'],
  },
});
