import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useEffectEvent, useState } from 'react';
import { Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { colors, fonts, mix, MIN_TOUCH, TIME } from '@/theme';
import { clockText, type LiveSession } from '@/workouts/live';

type Props = {
  rest: NonNullable<LiveSession['rest']>;
  color: string;
  /** Com o teclado aberto sobra pouca altura: fica só o tempo e o pular. */
  slim: boolean;
  onChange: (seconds: number) => void;
  onPause: () => void;
  onResume: () => void;
  onEnd: () => void;
};

/** Descanso: a barra esvazia com o tempo, sem tapar a tabela. Tocar no tempo pausa e continua. */
export function RestBar({ rest, color, slim, onChange, onPause, onResume, onEnd }: Props) {
  const reduce = useReduceMotion();
  const { endsAt, total } = rest;
  const [now, setNow] = useState(Date.now);
  const paused = typeof rest.left === 'number';
  const left = rest.left ?? Math.max(0, endsAt - now);

  const tick = useEffectEvent(() => {
    const time = Date.now();
    setNow(time);
    if (paused || time < endsAt) return;
    // Ao voltar para o app muito depois, o aviso já não serve.
    if (time - endsAt < 3000) Vibration.vibrate(400);
    onEnd();
  });
  useEffect(() => {
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, []);

  // Arredonda para cima: o zero só aparece quando acabou.
  const clock = clockText(Math.ceil(left / 1000) * 1000);
  const share = Math.min(1, left / 1000 / total);
  return (
    <Animated.View
      entering={reduce ? undefined : SlideInDown.duration(TIME.swap)}
      exiting={reduce ? undefined : SlideOutDown.duration(TIME.fade)}
      style={[styles.bar, slim && styles.slim, { backgroundColor: mix(color, colors.background, 0.3) }]}>
      <Animated.View
        style={[styles.fill, { backgroundColor: color, width: `${share * 100}%` }, !reduce && { transitionProperty: 'width', transitionDuration: 200, transitionTimingFunction: 'linear' }]}
      />
      <Pressable
        style={[styles.time, slim && styles.line]} onPress={paused ? onResume : onPause} accessibilityRole="button"
        accessibilityLabel={`${paused ? 'Descanso pausado' : 'Descanso'}: ${clock}. ${paused ? 'Continuar' : 'Pausar'}`}>
        <View style={styles.label}>
          <MaterialCommunityIcons name={paused ? 'play' : 'pause'} size={15} color={colors.onColor} />
          <Text style={styles.labelText} numberOfLines={1} maxFontSizeMultiplier={1.1}>
            {paused ? 'Pausado' : 'Descanso'}
          </Text>
        </View>
        <Text style={[styles.clock, slim && styles.clockSlim]} maxFontSizeMultiplier={1.1}>
          {clock}
        </Text>
      </Pressable>
      {!slim && <Small label="−15 s" spoken="Descansar 15 segundos a menos" onPress={() => onChange(-15)} />}
      {!slim && <Small label="+15 s" spoken="Descansar 15 segundos a mais" onPress={() => onChange(15)} />}
      <Small label="Pular" spoken="Pular descanso" onPress={onEnd} strong />
    </Animated.View>
  );
}

function Small({ label, spoken, onPress, strong = false }: { label: string; spoken: string; onPress: () => void; strong?: boolean }) {
  return (
    <Pressable style={({ pressed }) => [styles.small, strong && styles.strong, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={spoken}>
      <Text style={[styles.smallText, strong && styles.strongText]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 72, borderRadius: 36, paddingLeft: 20, paddingRight: 12, overflow: 'hidden' },
  slim: { height: 48, borderRadius: 24, paddingRight: 2 },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  time: { flex: 1, minHeight: MIN_TOUCH, justifyContent: 'center' },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 8 },
  label: { flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: -3 },
  labelText: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 16, color: colors.onColor },
  clock: { fontFamily: fonts.title, fontSize: 28, lineHeight: 32, color: colors.onColor, fontVariant: ['tabular-nums'] },
  clockSlim: { fontSize: 20, lineHeight: 24 },
  small: { height: MIN_TOUCH, borderRadius: 22, paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0b0c0d22' },
  smallText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.onColor },
  strong: { backgroundColor: colors.background, paddingHorizontal: 15 },
  strongText: { color: colors.text },
  pressed: { opacity: 0.7 },
});
