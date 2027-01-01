import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';


import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { SNAP, TIME } from '@/theme';

/** Onde a foto está na tela, redonda. */
export type FaceSpot = { x: number; y: number; size: number };

const SIDE = 32;
const MAX = 380;

/** A foto de perfil grande, que cresce de onde foi tocada. Tocar em qualquer lugar a devolve. */
export function FaceViewer({ from, url, name, onClose }: { from: FaceSpot; url: string; name: string; onClose: () => void }) {
  const window = useWindowDimensions();
  const reduce = useReduceMotion();
  const open = useSharedValue(0);
  const size = Math.min(window.width - SIDE * 2, window.height - SIDE * 2, MAX);
  useEffect(() => {
    open.set(reduce ? withTiming(1, { duration: TIME.fade }) : withSpring(1, SNAP));
  }, [open, reduce]);
  const close = () =>
    open.set(
      withTiming(0, { duration: TIME.fade }, (done) => {
        if (done) scheduleOnRN(onClose);
      }),
    );
  const shade = useAnimatedStyle(() => ({ opacity: open.get() }));
  // Sem movimento, ela só aparece no meio da tela.
  const dx = from.x + from.size / 2 - window.width / 2;
  const dy = from.y + from.size / 2 - window.height / 2;
  const grow = useAnimatedStyle(() => {
    const p = open.get();
    if (reduce) return { opacity: p, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
    const small = from.size / size;
    return { opacity: 1, transform: [{ translateX: dx * (1 - p) }, { translateY: dy * (1 - p) }, { scale: small + (1 - small) * p }] };
  }, [dx, dy, from.size, reduce, size]);
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <Pressable style={styles.screen} onPress={close} accessibilityRole="button" accessibilityLabel={`Foto de ${name}. Fechar`}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.shade, shade]} />
        <Animated.View style={[{ width: size, height: size, borderRadius: size / 2 }, styles.face, grow]}>
          <View style={StyleSheet.absoluteFill}>
            <Image source={url} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" />
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  /** Escuro nos dois modos, como na foto de um post aberta. */
  shade: { backgroundColor: 'rgba(0, 0, 0, 0.88)' },
  face: { overflow: 'hidden' },
});
