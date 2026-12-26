import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Chameleon } from '@/components/onboarding/chameleon';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { fonts, GLIDE, setAppearance, themed, THEMES, useAppearance, useTheme, type Appearances, type Theme } from '@/theme';

const WIDTH = 84;
const HEIGHT = 128;
const RADIUS = 18;
const PET = 46;
/** Altura do camaleão, nas proporções do desenho dele. */
const TALL = Math.round(PET * (330 / 390));

const LOOKS: { value: Appearances; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'system', label: 'Do celular' },
  { value: 'dark', label: 'Escuro' },
];

/** O app em miniatura, nas cores de verdade de cada modo. */
function Mini({ theme }: { theme: Theme }) {
  const { colors, modalities } = theme;
  return (
    <View style={[styles.mini, { backgroundColor: colors.background }]}>
      <View style={[styles.words, { width: 34, height: 6, backgroundColor: colors.text }]} />
      <View style={[styles.words, { width: 50, height: 4, backgroundColor: colors.glass }]} />
      <View style={styles.pile}>
        <View style={[styles.folder, { backgroundColor: modalities.run.color }]} />
        <View style={[styles.folder, styles.over, { backgroundColor: modalities.home.color }]} />
        <View style={[styles.folder, styles.over, styles.front, { backgroundColor: modalities.gym.color }]}>
          <View style={[styles.play, { backgroundColor: colors.background }]} />
        </View>
      </View>
      <View style={[styles.bar, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={[styles.dot, { backgroundColor: colors.icon }]} />
        <View style={[styles.plus, { backgroundColor: colors.action }]} />
        <View style={[styles.dot, { backgroundColor: colors.icon }]} />
      </View>
    </View>
  );
}

/** Três miniaturas do app, e o camaleão em cima da escolhida: ele pula de uma para a outra e troca de cor, como sempre faz. */
export function AppearancePicker() {
  const { colors, modalities } = useTheme();
  const look = useStyles();
  const reduce = useReduceMotion();
  const chosen = useAppearance();
  const at = LOOKS.findIndex((l) => l.value === chosen);
  const [wide, setWide] = useState(0);
  const place = useSharedValue(at);
  const jump = useSharedValue(0);
  useEffect(() => {
    if (place.get() === at) return;
    place.set(reduce ? at : withSpring(at, GLIDE));
    if (!reduce) jump.set(withSequence(withTiming(1, { duration: 150 }), withSpring(0, GLIDE)));
  }, [at, jump, place, reduce]);
  const third = wide / LOOKS.length;
  /** Em celular estreito, as miniaturas encolhem para não se encostarem. */
  const size = wide > 0 ? Math.min(1, (third - 10) / (WIDTH + 5)) : 1;
  const pet = useAnimatedStyle(() => ({ transform: [{ translateX: (place.get() + 0.5) * third - PET / 2 }, { translateY: -jump.get() * 16 }] }));
  const tint = { light: modalities.meal.color, system: colors.action, dark: modalities.gym.color }[chosen];

  return (
    <View style={look.box} accessibilityRole="radiogroup" accessibilityLabel="Aparência" onLayout={(e) => setWide(e.nativeEvent.layout.width - PAD * 2)}>
      <View style={styles.row}>
        {LOOKS.map(({ value, label }) => {
          const on = value === chosen;
          return (
            <View key={value} style={styles.option}>
              <Tap style={styles.touch} onPress={() => setAppearance(value)} accessibilityRole="radio" aria-checked={on} accessibilityLabel={label}>
                <View style={[look.frame, on && { borderColor: tint }, size < 1 && { transform: [{ scale: size }], marginBottom: -(1 - size) * (HEIGHT + 5) }]}>
                  <Mini theme={value === 'dark' ? THEMES.dark : THEMES.light} />
                  {value === 'system' && (
                    <View style={styles.half}>
                      <View style={styles.shifted}>
                        <Mini theme={THEMES.dark} />
                      </View>
                    </View>
                  )}
                </View>
                <Text style={[look.label, on && look.on]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                  {label}
                </Text>
              </Tap>
            </View>
          );
        })}
        {wide > 0 && (
          <Animated.View style={[styles.pet, pet]}>
            <Chameleon size={PET} color={tint} background={colors.card} look={{ x: 0.1, y: 0.9 }} />
          </Animated.View>
        )}
      </View>
    </View>
  );
}

const PAD = 12;
const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingTop: TALL - 4 },
  /** Só a largura é dividida. Um `flex` no que está dentro faria o iPhone esticar a caixa até o fim da tela. */
  option: { flex: 1, alignItems: 'center' },
  touch: { alignItems: 'center', gap: 8 },
  half: { position: 'absolute', right: 0, top: 0, bottom: 0, width: WIDTH / 2, overflow: 'hidden' },
  shifted: { position: 'absolute', right: 0, top: 0 },
  pet: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' },
  mini: { width: WIDTH, height: HEIGHT, paddingTop: 16, paddingHorizontal: 9 },
  words: { borderRadius: 3, marginBottom: 5 },
  pile: { marginTop: 5 },
  folder: { height: 26, borderRadius: 7 },
  over: { marginTop: -14 },
  front: { height: 32, alignItems: 'flex-end', justifyContent: 'center', paddingRight: 6 },
  play: { width: 13, height: 13, borderRadius: 7 },
  bar: {
    position: 'absolute', left: 9, right: 9, bottom: 8, height: 18, borderRadius: 9, borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  plus: { width: 12, height: 12, borderRadius: 6 },
});

const useStyles = themed(({ colors }) => ({
  box: { borderRadius: 24, borderCurve: 'continuous', backgroundColor: colors.card, paddingHorizontal: PAD, paddingTop: 10, paddingBottom: 14, gap: 10 },
  frame: { borderRadius: RADIUS, borderCurve: 'continuous', borderWidth: 2.5, borderColor: colors.line, overflow: 'hidden', transformOrigin: 'top' },
  label: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  on: { fontFamily: fonts.bodySemiBold, color: colors.text },
}));
