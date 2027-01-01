import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { ART } from '@/nutrition/art';
import { BIG_ART } from '@/nutrition/big-art';
import { BRAND_ART } from '@/nutrition/brand-art';
import { MIN_TOUCH, TIME } from '@/theme';

/** A foto do alimento na tela inteira. Tocar em qualquer lugar fecha. */
export function FoodPhoto({ art, name, onClose }: { art: string; name: string; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const size = Math.min(width - 32, height * 0.6, 520);
  const small = ART[art] ?? BRAND_ART[art];
  return (
    <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={[StyleSheet.absoluteFill, styles.back]} onAccessibilityEscape={onClose}>
      <Pressable style={styles.fill} onPress={onClose} accessibilityRole="button" accessibilityLabel={`Foto: ${name}. Fechar`}>
        <Animated.View entering={reduce ? undefined : ZoomIn.springify().damping(17).stiffness(220)}>
          <Image source={BIG_ART[art] ?? small} placeholder={small} placeholderContentFit="contain" style={{ width: size, height: size }} contentFit="contain" aria-hidden />
        </Animated.View>
      </Pressable>
      <View style={[styles.close, { top: insets.top + 6 }]} aria-hidden>
        <MaterialCommunityIcons name="close" size={26} color="#ffffff" />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  back: { backgroundColor: 'rgba(8, 9, 10, 0.93)' },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  close: { position: 'absolute', right: 10, width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
});
