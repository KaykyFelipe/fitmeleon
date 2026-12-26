import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useEffectEvent, useState } from 'react';
import { Text, Vibration, View } from 'react-native';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import { fonts, MIN_TOUCH, mix, themed, TIME, useTheme } from '@/theme';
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
  const { colors } = useTheme();
  const barStyles = useBarStyles();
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
      style={[barStyles.bar, slim && barStyles.slim, { backgroundColor: mix(color, colors.ink, 0.3) }]}>
      <Animated.View
        style={[barStyles.fill, { backgroundColor: color, width: `${share * 100}%` }, !reduce && { transitionProperty: 'width', transitionDuration: 200, transitionTimingFunction: 'linear' }]}
      />
      <Pressable
        style={[barStyles.time, slim && barStyles.line]} onPress={paused ? onResume : onPause} accessibilityRole="button"
        accessibilityLabel={`${paused ? 'Descanso pausado' : 'Descanso'}: ${clock}. ${paused ? 'Continuar' : 'Pausar'}`}>
        <View style={barStyles.label}>
          <MaterialCommunityIcons name={paused ? 'play' : 'pause'} size={15} color={colors.onColor} />
          <Text style={barStyles.labelText} numberOfLines={1} maxFontSizeMultiplier={1.1}>
            {paused ? 'Pausado' : 'Descanso'}
          </Text>
        </View>
        <Text style={[barStyles.clock, slim && barStyles.clockSlim]} maxFontSizeMultiplier={1.1}>
          {clock}
        </Text>
      </Pressable>
      {!slim && <Small label="−15 s" spoken="Descansar 15 segundos a menos" onPress={() => onChange(-15)} />}
      {!slim && <Small label="+15 s" spoken="Descansar 15 segundos a mais" onPress={() => onChange(15)} />}
      <Small label="Pular" spoken="Pular descanso" onPress={onEnd} strong />
    </Animated.View>
  );
}

export function Small({ label, spoken, onPress, strong = false }: { label: string; spoken: string; onPress: () => void; strong?: boolean }) {
  const barStyles = useBarStyles();
  return (
    <Pressable style={({ pressed }) => [barStyles.small, strong && barStyles.strong, pressed && barStyles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={spoken}>
      <Text style={[barStyles.smallText, strong && barStyles.strongText]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** A barra do que vem sem descanso tem a mesma forma. */
export const useBarStyles = themed(({ colors }) => ({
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
}));
