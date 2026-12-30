import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { fonts, TIME } from '@/theme';

/** "+10s" ou "-10s" no lado tocado do vídeo. Some sozinho. */
export function JumpMark({ by, middle }: { by: number; middle: number }) {
  const seen = useSharedValue(1);
  useEffect(() => seen.set(withDelay(500, withTiming(0, { duration: TIME.fade }))), [seen]);
  const style = useAnimatedStyle(() => ({ opacity: seen.get() }));
  const ahead = by > 0;
  return (
    <Animated.View style={[styles.mark, { top: middle - HEIGHT / 2 }, ahead ? styles.right : styles.left, style]} accessibilityLiveRegion="polite">
      <MaterialCommunityIcons name={ahead ? 'fast-forward' : 'rewind'} size={17} color="#ffffff" />
      <Text style={styles.text} maxFontSizeMultiplier={1.2}>
        {ahead ? '+' : '-'}
        {Math.abs(by)}s
      </Text>
    </Animated.View>
  );
}

const HEIGHT = 38;
const styles = StyleSheet.create({
  mark: { position: 'absolute', height: HEIGHT, borderRadius: HEIGHT / 2, paddingHorizontal: 15, alignItems: 'center', gap: 7, backgroundColor: 'rgba(11, 12, 13, 0.78)', pointerEvents: 'none' },
  left: { left: 14, flexDirection: 'row' },
  right: { right: 14, flexDirection: 'row-reverse' },
  text: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: '#ffffff', fontVariant: ['tabular-nums'] },
});
