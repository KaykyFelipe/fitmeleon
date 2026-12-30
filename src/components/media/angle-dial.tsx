import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { MAX_ANGLE } from '@/media/crop';
import { fonts, MIN_TOUCH } from '@/theme';
import { DARK } from './bar';

/** Um grau a cada tantos pontos da tela. */
const STEP = 7;
const TICKS = Array.from({ length: MAX_ANGLE * 2 + 1 }, (_, i) => i - MAX_ANGLE);

type Props = { angle: SharedValue<number>; shown: number; onChange: (angle: number) => void };

/** A régua que endireita a foto: arrastar inclina de grau em grau, e o zero segura o dedo. */
export function AngleDial({ angle, shown, onChange }: Props) {
  const from = useSharedValue(0);
  const tell = (next: number) => {
    if (next === 0) haptic.select();
    onChange(next);
  };
  const drag = Gesture.Pan()
    .activeOffsetX([-3, 3])
    .onStart(() => from.set(angle.get()))
    .onUpdate((e) => {
      const raw = from.get() - e.translationX / STEP;
      const next = Math.abs(raw) < 1.2 ? 0 : Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, Math.round(raw)));
      if (next !== angle.get()) {
        angle.set(next);
        scheduleOnRN(tell, next);
      }
    });
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: -(angle.get() + MAX_ANGLE) * STEP }] }));
  const set = (next: number) => {
    const now = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, next));
    angle.set(now);
    tell(now);
  };
  return (
    <GestureDetector gesture={drag}>
      <View
        style={styles.box} accessible accessibilityRole="adjustable" accessibilityLabel="Endireitar" accessibilityValue={{ min: -MAX_ANGLE, max: MAX_ANGLE, now: shown, text: `${shown} graus` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => set(shown + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
        <Text style={[styles.value, shown !== 0 && styles.changed]}>{shown > 0 ? `+${shown}°` : `${shown}°`}</Text>
        <View style={styles.window}>
          <Animated.View style={[styles.row, row]}>
            {TICKS.map((t) => (
              <View key={t} style={styles.slot}>
                <View style={[styles.tick, t % 5 === 0 && styles.five, t === 0 && styles.zero]} />
              </View>
            ))}
          </Animated.View>
          <MaterialCommunityIcons name="menu-up" size={16} color={DARK.action} style={styles.mark} />
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, height: MIN_TOUCH + 4, alignItems: 'center' },
  value: { fontFamily: fonts.bodySemiBold, fontSize: 12.5, lineHeight: 16, color: DARK.textSecondary, fontVariant: ['tabular-nums'] },
  changed: { color: DARK.action },
  window: { alignSelf: 'stretch', flex: 1, overflow: 'hidden', alignItems: 'center' },
  // Começa no meio da janela: a conta do deslocamento parte do primeiro traço.
  row: { position: 'absolute', left: '50%', top: 4, height: 14, marginLeft: -STEP / 2, flexDirection: 'row', alignItems: 'flex-end' },
  slot: { width: STEP, alignItems: 'center' },
  tick: { width: 1.5, height: 7, borderRadius: 1, backgroundColor: DARK.glassStrong },
  five: { height: 12, backgroundColor: DARK.textSecondary },
  zero: { height: 14, width: 2, backgroundColor: DARK.text },
  mark: { position: 'absolute', bottom: -4 },
});
