import type { ReactNode } from 'react';
import { type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { Pressable, type PressableProps } from '@/components/pressable';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { SPRING, TIME } from '@/theme';

type Props = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children?: ReactNode };

/** Toque padrão de botão e cartão: afunda um pouco, volta com mola e vibra de leve. Segurar, quando faz alguma coisa, também vibra. */
export function Tap({ style, onPress, onLongPress, children, ...props }: Props) {
  const reduce = useReduceMotion();
  const pressed = useSharedValue(0);
  const sink = useAnimatedStyle(() => ({ transform: [{ scale: 1 - pressed.get() * 0.04 }] }));
  return (
    <Pressable
      accessibilityRole="button"
      {...props}
      onPressIn={() => !reduce && pressed.set(withTiming(1, { duration: TIME.touch }))}
      onPressOut={() => !reduce && pressed.set(withSpring(0, SPRING))}
      onPress={(event) => {
        haptic.tap();
        onPress?.(event);
      }}
      onLongPress={
        onLongPress &&
        ((event) => {
          haptic.select();
          onLongPress(event);
        })
      }>
      <Animated.View style={[style, sink]}>{children}</Animated.View>
    </Pressable>
  );
}
