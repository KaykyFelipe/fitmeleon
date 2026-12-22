import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useSnapDrag } from '@/components/onboarding/dials';
import { useSvgId } from '@/components/onboarding/use-svg-id';
import { colors, fonts } from '@/theme';

const TICK = 14;

type Props = {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  /** Um traço maior, com número, a cada `major` passos. */
  major: number;
  value: number;
  onChange: (value: number) => void;
  color: string;
  flex: number;
};

const text = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/** Número grande com a régua embaixo. Arraste, ou toque num traço para ir até ele. */
export function Dial({ label, unit, min, max, step, major, value, onChange, color, flex }: Props) {
  const fade = useSvgId('regua');
  const [width, setWidth] = useState(0);
  const count = Math.round((max - min) / step) + 1;
  const index = Math.min(count - 1, Math.max(0, Math.round((value - min) / step)));
  const valueAt = (i: number) => Number((min + i * step).toFixed(2));
  const { offset, gesture, moveTo } = useSnapDrag('x', count, TICK, index, (i) => onChange(valueAt(i)));
  const track = useAnimatedStyle(() => ({ transform: [{ translateX: width / 2 - offset.get() }] }));

  const jump = (x: number) => moveTo(index + Math.round((x - width / 2) / TICK));
  const tap = Gesture.Tap().onEnd((e) => {
    scheduleOnRN(jump, e.x);
  });

  // Desenha só os traços perto do valor, em blocos, para não redesenhar a cada passo.
  const block = Math.floor(index / 20) * 20;
  const first = Math.max(0, block - 20);
  const ticks = Array.from({ length: Math.min(count - 1, block + 40) - first + 1 }, (_, k) => first + k);
  const shown = text(value);

  return (
    <View style={{ flex, minWidth: 0 }}>
      <View style={styles.value} aria-hidden>
        <Text style={[styles.number, { fontSize: shown.length > 5 ? 36 : shown.length > 4 ? 44 : 56 }]}>{shown}</Text>
        <Text style={styles.unit}>{unit}</Text>
      </View>
      <GestureDetector gesture={Gesture.Exclusive(gesture, tap)} touchAction="pan-y">
        <View
          style={styles.dial}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ text: `${shown} ${unit}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => moveTo(index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
          <Animated.View style={[styles.track, track]}>
            {ticks.map((i) => {
              const big = Math.round(valueAt(i) / step) % major === 0;
              return (
                <View key={i} style={[styles.tick, { left: i * TICK }]}>
                  {big && <Text style={styles.label}>{text(valueAt(i))}</Text>}
                  <View style={[styles.line, big && styles.big]} />
                </View>
              );
            })}
          </Animated.View>
          <View style={[styles.needle, { left: width / 2 - 2, backgroundColor: color }]} />
          <View style={styles.fade}>
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id={fade} x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor={colors.background} stopOpacity={1} />
                  <Stop offset="0.25" stopColor={colors.background} stopOpacity={0} />
                  <Stop offset="0.75" stopColor={colors.background} stopOpacity={0} />
                  <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill={`url(#${fade})`} />
            </Svg>
          </View>
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  value: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 4, height: 64 },
  number: { fontFamily: fonts.title, lineHeight: 64, color: colors.text, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: fonts.body, fontSize: 15, color: colors.textSecondary },
  dial: { height: 66, overflow: 'hidden', cursor: 'pointer' },
  track: { position: 'absolute', top: 0, bottom: 0, left: 0 },
  tick: { position: 'absolute', bottom: 0, width: 60, marginLeft: -30, alignItems: 'center', gap: 6 },
  label: { fontFamily: fonts.number, fontSize: 13, color: colors.textSecondary, userSelect: 'none' },
  line: { width: 2, height: 13, borderRadius: 1, backgroundColor: '#4a4f55' },
  big: { height: 24 },
  needle: { position: 'absolute', bottom: 0, width: 4, height: 30, borderRadius: 2, pointerEvents: 'none' },
  fade: { ...StyleSheet.absoluteFill, pointerEvents: 'none' },
});
