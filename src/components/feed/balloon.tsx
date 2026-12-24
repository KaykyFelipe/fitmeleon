import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconName } from '@/components/onboarding/controls';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { colors, fonts, GLIDE, TIME } from '@/theme';

/** Onde a pessoa tocou, na tela. */
export type Spot = { x: number; y: number };
export type Option = { label: string; icon: IconName; danger?: boolean; onPress: () => void };

export const DANGER = '#ff6b5e';
const WIDTH = 236;
const LINE = 48;
const PAD = 8;
const EDGE = 12;
/** Distância do dedo: o menu nasce colado nele, sem ficar escondido embaixo. */
const NEAR = 14;

/** Onde o balão cabe: para baixo do toque ou, sem espaço, para cima, sempre inteiro na tela. */
export function placeBalloon(spot: Spot, size: { width: number; height: number }, room: { left: number; top: number; right: number; bottom: number }) {
  const left = Math.min(Math.max(spot.x - size.width / 2, room.left), room.right - size.width);
  const below = spot.y + NEAR + size.height <= room.bottom;
  const wanted = below ? spot.y + NEAR : spot.y - NEAR - size.height;
  return { left, top: Math.max(room.top, Math.min(wanted, room.bottom - size.height)), below };
}

/** Menu que abre em cima do ponto tocado, como o do iPhone. Fica dentro de um `Modal`. */
export function Balloon({ spot, options, onClose }: { spot: Spot; options: Option[]; onClose: () => void }) {
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const height = options.length * LINE + PAD * 2;
  const { left, top, below } = placeBalloon(spot, { width: WIDTH, height }, {
    left: EDGE, right: window.width - EDGE, top: insets.top + EDGE, bottom: window.height - insets.bottom - EDGE,
  });
  const open = useSharedValue(0);
  useEffect(() => {
    open.set(reduce ? withTiming(1, { duration: TIME.fade }) : withSpring(1, GLIDE));
  }, [open, reduce]);
  // Cresce a partir do dedo: a origem é o canto mais perto de onde ele tocou.
  const from = { transformOrigin: [Math.min(WIDTH, Math.max(0, spot.x - left)), below ? 0 : height, 0] };
  const grow = useAnimatedStyle(() => ({ opacity: Math.min(1, open.get() * 1.6), transform: [{ scale: reduce ? 1 : 0.5 + open.get() * 0.5 }] }));
  return (
    <View style={styles.fill}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar o menu" />
      <Animated.View style={[styles.box, from, { left, top }, grow]} accessibilityViewIsModal>
        {options.map((o) => (
          <Pressable
            key={o.label}
            style={({ pressed }) => [styles.option, pressed && styles.pressed]}
            onPress={() => {
              haptic.tap();
              o.onPress();
            }}
            accessibilityRole="menuitem">
            <MaterialCommunityIcons name={o.icon} size={21} color={o.danger ? DANGER : colors.text} />
            <Text style={[styles.label, o.danger && { color: DANGER }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {o.label}
            </Text>
          </Pressable>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  box: {
    position: 'absolute', width: WIDTH, paddingVertical: PAD, borderRadius: 24, borderWidth: 1, borderColor: '#3a3e44', backgroundColor: '#22252a',
    boxShadow: '0 14px 44px rgba(0, 0, 0, 0.6)',
  },
  option: { height: LINE, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20 },
  pressed: { backgroundColor: 'rgba(255, 255, 255, 0.07)' },
  label: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.text },
});
