import { useEffect, useEffectEvent, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, Vibration, View } from 'react-native';
import Animated, { Easing, SlideInDown, SlideOutDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Cta } from '@/components/onboarding/controls';
import { useReduceMotion } from '@/lib/motion';
import { colors, fonts } from '@/theme';
import { clockText, type LiveSession } from '@/workouts/live';

/** Uma onda que se repete a cada 400 unidades: andar meia largura volta ao mesmo desenho. */
const wave = (y: number) => `M0 ${y}Q100 ${y - 26} 200 ${y}T400 ${y}T600 ${y}T800 ${y}V900H0Z`;

type Props = {
  rest: NonNullable<LiveSession['rest']>;
  next: string;
  color: string;
  onChange: (seconds: number) => void;
  onEnd: () => void;
};

/** Descanso: a tela enche da cor do treino e esvazia junto com o tempo. */
export function Rest({ rest, next, color, onChange, onEnd }: Props) {
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const { endsAt, total } = rest;
  const [now, setNow] = useState(Date.now);
  const left = Math.max(0, endsAt - now);

  const tick = useEffectEvent(() => {
    const time = Date.now();
    setNow(time);
    if (time < endsAt) return;
    // Ao voltar para o app muito depois, o aviso já não serve.
    if (time - endsAt < 3000) Vibration.vibrate(400);
    onEnd();
  });
  useEffect(() => {
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, []);

  const level = useSharedValue(Math.min(1, left / 1000 / total));
  const drift = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    const ms = Math.max(0, endsAt - Date.now());
    level.set(withTiming(Math.min(1, ms / 1000 / total), { duration: 200 }, () => {
      level.set(withTiming(0, { duration: Math.max(0, ms - 200), easing: Easing.linear }));
    }));
  }, [endsAt, level, reduce, total]);
  useEffect(() => {
    if (!reduce) drift.set(withRepeat(withTiming(1, { duration: 3200, easing: Easing.linear }), -1));
  }, [drift, reduce]);
  // Sem movimento, o nível desce aos passos do relógio.
  useEffect(() => {
    if (reduce) level.set(Math.min(1, left / 1000 / total));
  }, [left, level, reduce, total]);

  const liquid = useAnimatedStyle(() => ({ transform: [{ translateX: -drift.get() * width }, { translateY: (1 - level.get()) * height }] }));
  // Arredonda para cima: o zero só aparece quando acabou.
  const clock = clockText(Math.ceil(left / 1000) * 1000);

  return (
    <Animated.View
      style={styles.screen}
      entering={reduce ? undefined : SlideInDown.duration(420)}
      exiting={reduce ? undefined : SlideOutDown.duration(320)}
      accessibilityViewIsModal>
      <Animated.View style={[styles.liquid, { width: width * 2, height: height + 60 }, liquid]}>
        <Svg width="100%" height="100%" viewBox="0 0 800 844" preserveAspectRatio="none">
          <Path d={wave(34)} fill={color} opacity={0.45} />
          <Path d={wave(48)} fill={color} opacity={0.9} />
        </Svg>
      </Animated.View>

      <View style={[styles.content, { paddingTop: insets.top + 72, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.top}>
          <Text style={styles.title} accessibilityRole="header">
            Descanso
          </Text>
          <Text style={styles.next}>{next}</Text>
        </View>
        <Text style={[styles.clock, clock.length > 4 && styles.long]} accessibilityRole="timer">
          {clock}
        </Text>
        <View style={styles.actions}>
          <View style={styles.row}>
            <Adjust label="−15 s" spoken="Descansar 15 segundos a menos" onPress={() => onChange(-15)} />
            <Adjust label="+15 s" spoken="Descansar 15 segundos a mais" onPress={() => onChange(15)} />
          </View>
          <Cta label="Pular descanso" onPress={onEnd} color={colors.text} />
        </View>
      </View>
    </Animated.View>
  );
}

function Adjust({ label, spoken, onPress }: { label: string; spoken: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.adjust, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={spoken}>
      <Text style={styles.adjustText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, zIndex: 5, overflow: 'hidden', backgroundColor: colors.background },
  liquid: { position: 'absolute', top: 0, left: 0 },
  content: { flex: 1, justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16 },
  top: { alignItems: 'center', gap: 6 },
  title: { fontFamily: fonts.title, fontSize: 24, color: colors.text },
  next: { fontFamily: fonts.titleMedium, fontSize: 19, lineHeight: 26, color: colors.text, textAlign: 'center' },
  clock: { fontFamily: fonts.title, fontSize: 108, lineHeight: 120, color: colors.text, fontVariant: ['tabular-nums'] },
  long: { fontSize: 84 },
  actions: { width: '100%', maxWidth: 528, gap: 12 },
  row: { flexDirection: 'row', gap: 12 },
  adjust: { flex: 1, minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#ffffff66', backgroundColor: colors.background },
  pressed: { opacity: 0.75 },
  adjustText: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
});
