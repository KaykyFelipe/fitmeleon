import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { colors, GLIDE, TIME } from '@/theme';

type Picture = { url: string; width: number; height: number };
type Frame = { x: number; y: number; width: number; height: number };

const EDGE = 14;
/** Quanto puxar a foto para ela fechar. */
const LET_GO = 90;

/** No navegador, o clique na foto aberta chegaria ao post, que está em volta dela no código, e abriria ele. */
const alone: object = Platform.OS === 'web' ? { onClick: (e: { stopPropagation: () => void }) => e.stopPropagation() } : {};

type Props = {
  photo: Picture;
  label: string;
  radius: number;
  /** Cópia de uma foto que já está na tela: aparece pronta, sem clarear. */
  still?: boolean;
  /** Descarta o toque de quem segurou e soltou. */
  tapped?: (run?: () => void) => (() => void) | undefined;
};

/** Foto do post. Tocar faz ela saltar da tela, sem abrir o post. Quem cuida de segurar é `Held`. */
export function PeekPhoto({ photo, label, radius, still = false, tapped = (run) => run }: Props) {
  const reduce = useReduceMotion();
  const box = useRef<ComponentRef<typeof View>>(null);
  const [from, setFrom] = useState<Frame | null>(null);
  const press = useSharedValue(0);
  const sink = useAnimatedStyle(() => ({ transform: [{ scale: 1 - press.get() * 0.04 }] }));
  const open = () =>
    box.current?.measureInWindow((x, y, width, height) => {
      haptic.tap();
      press.set(0);
      setFrom({ x, y, width, height });
    });
  return (
    <View ref={box} style={styles.fill} collapsable={false}>
      <Pressable
        style={styles.fill}
        onPress={() => tapped(open)?.()}
        onPressIn={() => !reduce && press.set(withTiming(1, { duration: TIME.touch }))}
        onPressOut={() => press.set(withTiming(0, { duration: TIME.fade }))}
        accessibilityRole="imagebutton"
        accessibilityLabel={label}
        accessibilityHint="Amplia a foto">
        {/* Aberta, a foto sai do lugar: fica o espaço vazio até ela voltar. */}
        <Animated.View style={[styles.fill, sink, from && styles.away]}>
          <Image source={photo.url} style={styles.fill} contentFit="cover" transition={still ? 0 : 200} cachePolicy="memory-disk" />
        </Animated.View>
      </Pressable>
      {from && (
        <View {...alone}>
          <Peek photo={photo} from={from} radius={radius} onClosed={() => setFrom(null)} />
        </View>
      )}
    </View>
  );
}

function Peek({ photo, from, radius, onClosed }: { photo: Picture; from: Frame; radius: number; onClosed: () => void }) {
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const open = useSharedValue(0);
  const drag = useSharedValue({ x: 0, y: 0 });

  const ratio = photo.width > 0 && photo.height > 0 ? photo.width / photo.height : from.width / from.height;
  const roomW = window.width - EDGE * 2;
  const roomH = window.height - insets.top - insets.bottom - EDGE * 4;
  const width = Math.min(roomW, roomH * ratio);
  const height = width / ratio;
  const to = { x: (window.width - width) / 2, y: (window.height - height) / 2, width, height };

  useEffect(() => {
    open.set(reduce ? withTiming(1, { duration: TIME.fade }) : withSpring(1, GLIDE));
  }, [open, reduce]);

  const close = () => {
    drag.set(withTiming({ x: 0, y: 0 }, { duration: TIME.fade }));
    open.set(
      withTiming(0, { duration: reduce ? TIME.fade : 240 }, (done) => {
        if (done) scheduleOnRN(onClosed);
      }),
    );
  };

  const pull = Gesture.Pan()
    .onUpdate((e) => drag.set({ x: e.translationX, y: e.translationY }))
    .onEnd((e) => {
      if (Math.hypot(e.translationX, e.translationY) > LET_GO || Math.hypot(e.velocityX, e.velocityY) > 900) scheduleOnRN(close);
      else drag.set(withSpring({ x: 0, y: 0 }, GLIDE));
    });
  const touch = Gesture.Tap().onEnd(() => scheduleOnRN(close));

  const back = useAnimatedStyle(() => ({ opacity: Math.min(1, open.get()) * (1 - Math.min(0.5, Math.hypot(drag.get().x, drag.get().y) / 500)) }));
  const picture = useAnimatedStyle(() => {
    const t = open.get();
    const { x, y } = drag.get();
    // Sem movimento, a foto já aparece no lugar final e só clareia.
    const k = reduce ? 1 : t;
    const between = (a: number, b: number) => a + (b - a) * k;
    return {
      opacity: reduce ? t : 1,
      left: between(from.x, to.x),
      top: between(from.y, to.y),
      width: between(from.width, to.width),
      height: between(from.height, to.height),
      borderRadius: between(radius, 22),
      transform: [{ translateX: x }, { translateY: y }, { scale: 1 - Math.min(0.25, Math.hypot(x, y) / 1200) }],
    };
  });

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View style={[StyleSheet.absoluteFill, back]}>
          {/* O desfoque do Android não alcança o que está atrás de uma janela: lá, o fundo só escurece mais. */}
          {Platform.OS !== 'android' && <BlurView style={StyleSheet.absoluteFill} intensity={40} tint="dark" />}
          <Pressable style={[styles.fill, styles.shade]} onPress={close} accessibilityRole="button" accessibilityLabel="Fechar a foto" />
        </Animated.View>
        <GestureDetector gesture={Gesture.Exclusive(pull, touch)}>
          <Animated.View style={[styles.picture, picture]} accessible accessibilityRole="image" accessibilityLabel="Foto ampliada">
            {/* O toque fica com a moldura: no navegador, a imagem se deixaria arrastar como arquivo. */}
            <Image source={photo.url} style={[styles.fill, styles.still]} contentFit="cover" cachePolicy="memory-disk" />
          </Animated.View>
        </GestureDetector>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  away: { opacity: 0 },
  still: { pointerEvents: 'none' },
  shade: { backgroundColor: Platform.OS === 'android' ? 'rgba(9, 10, 11, 0.9)' : 'rgba(9, 10, 11, 0.45)' },
  picture: { position: 'absolute', overflow: 'hidden', backgroundColor: colors.card, boxShadow: '0 18px 50px rgba(0, 0, 0, 0.55)' },
});
