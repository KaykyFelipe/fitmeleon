import { useEffect, useState, type ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Orb } from '@/components/capsule';
import { Glass } from '@/components/glass';
import { HiddenLogo } from '@/components/hidden-logo';
import { Perch } from '@/components/perch';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { floating, fonts, GLIDE, themed, TIME, useTheme } from '@/theme';

/** Um pedaço da tela, como o botão que abriu o painel. */
export type Rect = { x: number; y: number; width: number; height: number };

const RADIUS = 34;
const EDGE = 10;
/** Espaço entre o botão e o painel. */
const GAP = 10;
/** De que tamanho o painel parte, dentro do botão. */
const START = 0.16;

type Props = {
  /** O botão tocado: o vidro nasce dele e volta para ele. */
  from: Rect;
  title: string;
  /** O resultado, ao vivo. */
  detail: string;
  color: string;
  /** Alguma coisa está escolhida. */
  lit: boolean;
  look?: { x: number; y: number };
  onClear: () => void;
  onClose: () => void;
  children: ReactNode;
};

/** Painel de vidro que cresce do botão tocado, com o camaleão na borda. Cada toque já vale: fecha no visto, fora dele ou com o voltar do celular. */
export function GlassPanel({ from, title, detail, color, lit, look, onClear, onClose, children }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const reduce = useReduceMotion();
  const [tall, setTall] = useState(0);
  const show = useSharedValue(0);
  const leaving = useSharedValue(false);
  const width = Math.min(window.width - EDGE * 2, 520);
  const left = (window.width - width) / 2;
  // Em cima do vidro ainda cabe o camaleão.
  const [first, last] = [insets.top + 54, window.height - Math.max(insets.bottom, EDGE)];
  const above = from.y + from.height / 2 > window.height / 2;
  const wanted = above ? from.y - GAP - tall : from.y + from.height + GAP;
  const top = Math.max(first, Math.min(wanted, last - tall));

  useEffect(() => {
    if (tall > 0) show.set(reduce ? withTiming(1, { duration: TIME.fade }) : withSpring(1, GLIDE));
  }, [reduce, show, tall]);
  const close = () => {
    if (leaving.get()) return;
    leaving.set(true);
    show.set(withTiming(0, { duration: 170 }, () => scheduleOnRN(onClose)));
  };

  // O vidro do iPhone não clareia aos poucos: entra inteiro, pequeno, e quem clareia é o que está escrito nele.
  const shape = useAnimatedStyle(() => ({ opacity: reduce ? show.get() : show.get() > 0.01 ? 1 : 0, transform: [{ scale: reduce ? 1 : START + (1 - START) * show.get() }] }));
  const inside = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, show.get() * 2 - 0.9)) }));
  const shade = useAnimatedStyle(() => ({ opacity: Math.min(1, show.get()) }));

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <GestureHandlerRootView style={styles.fill}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.shade, shade]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel="Fechar" />
        <Animated.View
          style={[styles.panel, { left, top, width, transformOrigin: [from.x + from.width / 2 - left, from.y + from.height / 2 - top, 0] }, shape]}
          onLayout={(e) => setTall(e.nativeEvent.layout.height)} accessibilityViewIsModal onAccessibilityEscape={close}>
          {tall > 0 && <Perch color={lit ? color : colors.action} look={look} />}
          <View style={[StyleSheet.absoluteFill, styles.glass]}>
            <Glass radius={RADIUS} />
          </View>
          <Animated.View style={[{ maxHeight: last - first }, inside]}>
            <View style={styles.head}>
              <View style={styles.words}>
                <Text style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
                  {title}
                </Text>
                <Text style={styles.detail} accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.2}>
                  {detail}
                </Text>
              </View>
              {lit && (
                <Tap style={styles.clear} onPress={onClear}>
                  <Text style={styles.clearText} maxFontSizeMultiplier={1.2}>
                    Limpar
                  </Text>
                </Tap>
              )}
              <Orb icon="check" label="Pronto" fill={lit ? color : undefined} onPress={close} />
            </View>
            <ScrollView style={styles.scroll} bounces={false} showsVerticalScrollIndicator={false}>
              {children}
            </ScrollView>
          </Animated.View>
        </Animated.View>
        <HiddenLogo />
      </GestureHandlerRootView>
    </Modal>
  );
}

const useStyles = themed(({ colors, shadow }) => ({
  fill: { flex: 1 },
  shade: { backgroundColor: colors.shade, pointerEvents: 'none' },
  panel: { position: 'absolute' },
  glass: { borderRadius: RADIUS, borderWidth: 1, borderColor: colors.hairline, ...floating(`0 18px 50px ${shadow(0.6)}`), pointerEvents: 'none' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 22, paddingRight: 14, paddingTop: 14, paddingBottom: 6 },
  words: { flex: 1, minWidth: 0 },
  title: { fontFamily: fonts.title, fontSize: 22, lineHeight: 28, letterSpacing: -0.4, color: colors.text },
  detail: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.soft },
  clear: { minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' },
  clearText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  scroll: { flexGrow: 0 },
}));
