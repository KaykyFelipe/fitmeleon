import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Pressable } from '@/components/pressable';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

/** Arrastar com encaixe em índices de 0 a `count - 1`, a cada `spacing` pontos. */
export function useSnapDrag(axis: 'x' | 'y', count: number, spacing: number, index: number, onIndex: (i: number) => void) {
  const offset = useSharedValue(index * spacing);
  const start = useSharedValue(0);
  const max = (count - 1) * spacing;

  const pan = Gesture.Pan()
    .onBegin(() => {
      start.set(offset.get());
    })
    .onUpdate((e) => {
      const moved = axis === 'x' ? e.translationX : e.translationY;
      offset.set(Math.min(max, Math.max(0, start.get() - moved)));
    })
    .onEnd((e) => {
      const velocity = axis === 'x' ? e.velocityX : e.velocityY;
      const target = Math.round((offset.get() - velocity * 0.18) / spacing) * spacing;
      offset.set(withTiming(Math.min(max, Math.max(0, target)), { duration: 420 }));
    });
  // Na régua, o movimento vertical continua rolando a tela.
  const gesture = axis === 'x' ? pan.activeOffsetX([-6, 6]).failOffsetY([-14, 14]) : pan;

  useAnimatedReaction(
    () => Math.round(offset.get() / spacing),
    (current, previous) => {
      if (previous !== null && current !== previous) scheduleOnRN(onIndex, current);
    },
  );

  const moveTo = (i: number) => offset.set(withTiming(Math.min(count - 1, Math.max(0, i)) * spacing, { duration: 220 }));
  return { offset, gesture, moveTo };
}

// ---------- Roleta ----------

const ROW = 46;
const VISIBLE = 5;

type WheelProps = { label: string; items: string[]; index: number; onChange: (index: number) => void; flex?: number };

export function Wheel({ label, items, index, onChange, flex = 1 }: WheelProps) {
  const styles = useStyles();
  const { offset, gesture, moveTo } = useSnapDrag('y', items.length, ROW, index, onChange);
  const column = useAnimatedStyle(() => ({ transform: [{ translateY: ((VISIBLE - 1) / 2) * ROW - offset.get() }] }));
  const from = Math.max(0, index - 8);

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={[styles.wheel, { flex }]}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ text: items[index] }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => moveTo(index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
        <Animated.View style={column}>
          {items.slice(from, index + 9).map((item, k) => {
            const i = from + k;
            const distance = Math.abs(i - index);
            return (
              <Pressable key={item} style={[styles.wheelItem, { top: i * ROW }]} onPress={() => moveTo(i)}>
                <Animated.Text
                  style={[
                    styles.wheelText,
                    {
                      opacity: distance === 0 ? 1 : distance === 1 ? 0.45 : 0.16,
                      transform: [{ scale: distance === 0 ? 1.12 : distance === 1 ? 0.95 : 0.82 }],
                      transitionProperty: ['opacity', 'transform'],
                      transitionDuration: 140,
                    },
                  ]}>
                  {item}
                </Animated.Text>
              </Pressable>
            );
          })}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

export const WHEEL_HEIGHT = ROW * VISIBLE;
export const WHEEL_ROW = ROW;

// ---------- Régua ----------

const TICK = 12;

type RulerProps = {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  /** Um traço maior, com número, a cada `major` passos. */
  major: number;
  format: (value: number) => string;
  /** Distância entre traços: maior quando há poucos valores. */
  spacing?: number;
  color?: string;
};

/** Régua digital horizontal. Os botões − e + ajudam quem não consegue arrastar. */
export function Ruler({ label, min, max, step, value, onChange, major, format, spacing = TICK, color: given }: RulerProps) {
  const { colors } = useTheme();
  const color = given ?? colors.action;
  const styles = useStyles();
  const [width, setWidth] = useState(0);
  const count = Math.round((max - min) / step) + 1;
  const index = Math.min(count - 1, Math.max(0, Math.round((value - min) / step)));
  const valueAt = (i: number) => Number((min + i * step).toFixed(2));
  const { offset, gesture, moveTo } = useSnapDrag('x', count, spacing, index, (i) => onChange(valueAt(i)));
  const track = useAnimatedStyle(() => ({ transform: [{ translateX: width / 2 - offset.get() }] }));

  // Desenha só os traços perto do valor, em blocos, para não redesenhar a cada passo.
  const block = Math.floor(index / 20) * 20;
  const first = Math.max(0, block - 40);
  const last = Math.min(count - 1, block + 60);
  const ticks = Array.from({ length: last - first + 1 }, (_, k) => first + k);

  return (
    <View style={styles.rulerRow}>
      <StepButton icon="minus" label={`Diminuir ${label}`} onPress={() => moveTo(index - 1)} disabled={index === 0} />
      <GestureDetector gesture={gesture} touchAction="pan-y">
        <View
          style={styles.ruler}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ text: format(value) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => moveTo(index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
          <Animated.View style={[styles.track, track]}>
            {ticks.map((i) => {
              const units = Math.round(valueAt(i) / step);
              const isMajor = units % major === 0;
              return (
                <View key={i} style={[styles.tick, { left: i * spacing }]}>
                  <View style={[styles.tickLine, isMajor && styles.tickMajor]} />
                  {isMajor && <Text style={styles.tickLabel}>{format(valueAt(i))}</Text>}
                </View>
              );
            })}
          </Animated.View>
          <Animated.View
            pointerEvents="none"
            style={[styles.needle, { left: width / 2 - 1.5, backgroundColor: color, transitionProperty: 'backgroundColor', transitionDuration: 200 }]}
          />
        </View>
      </GestureDetector>
      <StepButton icon="plus" label={`Aumentar ${label}`} onPress={() => moveTo(index + 1)} disabled={index === count - 1} />
    </View>
  );
}

function StepButton({ icon, label, onPress, disabled }: { icon: 'minus' | 'plus'; label: string; onPress: () => void; disabled: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={[styles.stepButton, disabled && styles.off]} onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}>
      <MaterialCommunityIcons name={icon} size={20} color={colors.text} />
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  wheel: { height: WHEEL_HEIGHT, overflow: 'hidden', cursor: 'pointer' },
  wheelItem: { position: 'absolute', left: 0, right: 0, height: ROW, alignItems: 'center', justifyContent: 'center' },
  wheelText: { fontFamily: fonts.titleMedium, fontSize: 21, color: colors.text, userSelect: 'none' },
  rulerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ruler: { flex: 1, height: 84, overflow: 'hidden', cursor: 'pointer' },
  track: { position: 'absolute', top: 10, left: 0, height: 74 },
  tick: { position: 'absolute', width: 60, marginLeft: -30, alignItems: 'center' },
  tickLine: { width: 2, height: 18, borderRadius: 1, backgroundColor: colors.cardBorder },
  tickMajor: { height: 32, backgroundColor: colors.textSecondary },
  tickLabel: { marginTop: 6, fontFamily: fonts.number, fontSize: 13, color: colors.textSecondary, userSelect: 'none' },
  needle: { position: 'absolute', top: 2, width: 3, height: 42, borderRadius: 2 },
  stepButton: {
    width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder,
  },
  off: { opacity: 0.35 },
}));
