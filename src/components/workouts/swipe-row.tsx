import { useEffect, useLayoutEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeInUp, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Pressable } from '@/components/pressable';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fonts, SHUT, themed, TIME } from '@/theme';

const BUTTON = 86;
const GAP = 8;
const FLICK = 500;
/** Passando desta parte da largura, soltar já exclui. */
const FULL = 0.58;

/** Na borda da tela, o gesto de voltar do celular vem primeiro. */
const EDGE = 24;

type Props = {
  /** Para onde a linha anda. */
  to?: 'left' | 'right';
  /** O que está escrito no botão. */
  word?: string;
  label: string;
  /** Altura fixa, que diminui até sumir. Sem ela, quem fecha o lugar da linha é a lista. */
  height?: number;
  /** Respiro embaixo e em cima, que some junto com a linha. */
  below?: number;
  above?: number;
  /** Entra descendo da linha de cima. */
  enters?: boolean;
  /** O que a linha mostra. Se trocar depois de sair, a próxima aparece no lugar certo. */
  of?: unknown;
  /** Afastada, com o botão à mostra. */
  on: boolean;
  onSwiped: (on: boolean) => void;
  /** Vai sair: a partir daqui a altura diminui aos poucos. */
  onLeaving?: () => void;
  onErase: () => void;
  /** `calm` é para os toques de dentro da linha: soltar o dedo depois de puxar não conta como um. */
  children: (calm: (run: () => void) => () => void) => ReactNode;
};

/** A linha que se afasta para um lado e mostra o botão de excluir. Puxar até o fim exclui direto. O mesmo gesto no iPhone e no Android. */
export function SwipeRow({ to = 'left', word: said = 'Excluir', label, height, below = 0, above = 0, enters = false, of, on, onSwiped, onLeaving, onErase, children }: Props) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const side = to === 'right' ? 1 : -1;
  const flush = height === undefined;
  const inset = flush ? GAP : 0;
  /** Quanto a linha fica afastada com o botão à mostra. */
  const room = BUTTON + GAP + inset;
  /** Quanto a linha andou, sempre positivo. */
  const slide = useSharedValue(0);
  const grabbed = useSharedValue(0);
  const wide = useSharedValue(400);
  /** Puxou o bastante para excluir ao soltar. */
  const armed = useSharedValue(false);
  const pull = useSharedValue(0);
  const gone = useSharedValue(0);
  const leaving = useSharedValue(false);
  const dragged = useSharedValue(false);
  const settle = () => setTimeout(() => dragged.set(false), 60);
  useEffect(() => {
    if (!leaving.get()) slide.set(withSpring(on ? room : 0, SHUT));
  }, [leaving, on, room, slide]);
  useLayoutEffect(() => {
    if (!leaving.get()) return;
    leaving.set(false);
    armed.set(false);
    pull.set(0);
    slide.set(0);
  }, [armed, leaving, of, pull, slide]);

  const erase = () => {
    if (leaving.get()) return;
    leaving.set(true);
    haptic.tap();
    if (reduce) return onErase();
    onLeaving?.();
    slide.set(withTiming(wide.get() + GAP, { duration: TIME.fade, easing: Easing.out(Easing.quad) }, () => flush && scheduleOnRN(onErase)));
    if (!flush) gone.set(withTiming(1, { duration: 240, easing: Easing.inOut(Easing.quad) }, () => scheduleOnRN(onErase)));
  };
  const swipe = Gesture.Pan()
    .activeOffsetX(on ? [-10, 10] : side * 10)
    .hitSlop(side > 0 ? { left: -EDGE } : 0)
    .failOffsetY([-12, 12])
    .onStart(() => {
      grabbed.set(slide.get());
      dragged.set(true);
      // Só uma linha fica aberta por vez.
      if (!on) scheduleOnRN(onSwiped, false);
    })
    .onUpdate((e) => {
      if (leaving.get()) return;
      const x = Math.max(0, grabbed.get() + e.translationX * side);
      slide.set(x);
      const far = x > wide.get() * FULL;
      if (far === armed.get()) return;
      armed.set(far);
      pull.set(withTiming(far ? 1 : 0, { duration: TIME.fade }));
      scheduleOnRN(haptic.select);
    })
    .onEnd((e) => {
      if (leaving.get()) return;
      if (armed.get()) return void scheduleOnRN(erase);
      const speed = e.velocityX * side;
      const open = Math.abs(speed) > FLICK ? speed > 0 : slide.get() > room / 2;
      slide.set(withSpring(open ? room : 0, { ...SHUT, velocity: speed }));
      if (open !== on) scheduleOnRN(onSwiped, open);
    })
    .onFinalize((_, done) => {
      if (!done && !leaving.get()) slide.set(withSpring(on ? room : 0, SHUT));
      scheduleOnRN(settle);
    });

  const box = useAnimatedStyle(() => {
    if (height === undefined) return {};
    const left = 1 - gone.get();
    return { height: height * left, marginBottom: below * left, marginTop: above * left };
  });
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: slide.get() * side }] }));
  // O vermelho cresce com o dedo. O nome fica no lugar do botão e, perto de excluir, corre para a ponta de dentro.
  const red = useAnimatedStyle(() => ({ width: Math.max(0, slide.get() - GAP - inset), opacity: Math.min(1, slide.get() / 24) * (1 - gone.get()) }));
  const word = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, (slide.get() - room * 0.55) / (room * 0.4))),
    transform: [{ translateX: side * Math.max(0, slide.get() - room) * pull.get() }],
  }));

  return (
    <Animated.View entering={enters && !reduce ? FadeInUp.duration(200) : undefined} style={[flush ? styles.flush : styles.box, box]} onLayout={(e) => wide.set(e.nativeEvent.layout.width)}>
      <GestureDetector gesture={swipe} touchAction="pan-y">
        <View style={[styles.fill, !flush && { height }]} collapsable={false}>
          <Animated.View style={[styles.row, row]}>
            {children((run) => () => {
              if (!dragged.get()) run();
            })}
            {/* Com o botão à mostra, tocar na linha só a devolve ao lugar. */}
            {on && <Pressable style={StyleSheet.absoluteFill} onPress={() => onSwiped(false)} accessibilityRole="button" accessibilityLabel="Fechar" />}
          </Animated.View>
          <Animated.View style={[styles.red, side > 0 ? styles.fromLeft : styles.fromRight, flush && styles.inset, { pointerEvents: on ? 'auto' : 'none' }, red]} aria-hidden={!on}>
            <Pressable style={[styles.touch, side > 0 && styles.start]} onPress={erase} accessibilityRole="button" accessibilityLabel={label}>
              <Animated.Text style={[styles.word, word]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                {said}
              </Animated.Text>
            </Pressable>
          </Animated.View>
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

/** Até onde a linha vai para os lados: corta na borda do cartão, e não antes. */
const BLEED = 10;

const useStyles = themed(({ colors }) => ({
  box: { marginHorizontal: -BLEED, paddingHorizontal: BLEED, overflow: 'hidden' },
  flush: { overflow: 'hidden' },
  fill: { justifyContent: 'center' },
  row: { width: '100%' },
  fromLeft: { left: 0 },
  fromRight: { right: 0 },
  inset: { left: GAP, top: 6, bottom: 6 },
  red: { position: 'absolute', top: 0, bottom: 0, borderRadius: 16, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: colors.danger },
  touch: { flex: 1, justifyContent: 'center', alignItems: 'flex-end' },
  start: { alignItems: 'flex-start' },
  word: { width: BUTTON, textAlign: 'center', fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onColor },
}));
