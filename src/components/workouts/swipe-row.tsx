import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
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

type Props = {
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
  /** O que aparece do outro lado, puxando da esquerda para a direita. Até o fim, faz direto. */
  other?: { word: string; label: string; color: string; onPress: () => void };
  /** `calm` é para os toques de dentro da linha: soltar o dedo depois de puxar não conta como um. */
  children: (calm: (run: () => void) => () => void) => ReactNode;
};

/** A linha que se afasta para a esquerda e mostra o botão de excluir e, se houver, para a direita e mostra outra ação. Puxar até o fim faz direto. O mesmo gesto no iPhone e no Android. */
export function SwipeRow({ word: said = 'Excluir', label, height, below = 0, above = 0, enters = false, of, on, onSwiped, onLeaving, onErase, other, children }: Props) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const flush = height === undefined;
  const inset = flush ? GAP : 0;
  /** Quanto a linha fica afastada com o botão à mostra. */
  const room = BUTTON + GAP + inset;
  const both = other !== undefined;
  /** Que botão está à mostra: 1 é o de excluir, à direita; -1, o outro, à esquerda. */
  const [side, setSide] = useState<1 | -1>(1);
  const at = on ? side : 0;
  /** Quanto a linha andou: positivo para a esquerda, negativo para a direita. */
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
    if (!leaving.get()) slide.set(withSpring(at * room, SHUT));
  }, [at, leaving, room, slide]);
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
  const act = () => {
    armed.set(false);
    pull.set(0);
    slide.set(withSpring(0, SHUT));
    onSwiped(false);
    other?.onPress();
  };
  const swiped = (to: number) => {
    if (to) setSide(to > 0 ? 1 : -1);
    onSwiped(to !== 0);
  };
  const swipe = Gesture.Pan()
    .activeOffsetX(on || both ? [-10, 10] : -10)
    .failOffsetY([-12, 12])
    .onStart(() => {
      grabbed.set(slide.get());
      dragged.set(true);
      // Só uma linha fica aberta por vez.
      if (!on) scheduleOnRN(onSwiped, false);
    })
    .onUpdate((e) => {
      if (leaving.get()) return;
      const x = Math.max(both ? -wide.get() : 0, grabbed.get() - e.translationX);
      slide.set(x);
      const far = Math.abs(x) > wide.get() * FULL;
      if (far === armed.get()) return;
      armed.set(far);
      pull.set(withTiming(far ? 1 : 0, { duration: TIME.fade }));
      scheduleOnRN(haptic.select);
    })
    .onEnd((e) => {
      if (leaving.get()) return;
      const [x, was, speed] = [slide.get(), grabbed.get(), -e.velocityX];
      if (armed.get()) return void scheduleOnRN(x > 0 ? erase : act);
      // Um gesto rápido fecha o botão que estava à mostra, sem abrir o do outro lado.
      const to = Math.abs(speed) > FLICK ? (speed > 0 ? (was < 0 ? 0 : 1) : was > 0 || !both ? 0 : -1) : x > room / 2 ? 1 : x < -room / 2 ? -1 : 0;
      slide.set(withSpring(to * room, { ...SHUT, velocity: speed }));
      if (to !== at) scheduleOnRN(swiped, to);
    })
    .onFinalize((_, done) => {
      if (!done && !leaving.get()) slide.set(withSpring(at * room, SHUT));
      scheduleOnRN(settle);
    });

  const box = useAnimatedStyle(() => {
    if (height === undefined) return {};
    const left = 1 - gone.get();
    return { height: height * left, marginBottom: below * left, marginTop: above * left };
  });
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: -slide.get() }] }));
  // O vermelho cresce com o dedo. O nome fica no lugar do botão e, perto de excluir, corre para a ponta de dentro.
  const red = useAnimatedStyle(() => ({ width: Math.max(0, slide.get() - GAP - inset), opacity: Math.max(0, Math.min(1, slide.get() / 24)) * (1 - gone.get()) }));
  const left = useAnimatedStyle(() => ({ width: Math.max(0, -slide.get() - GAP - inset), opacity: Math.max(0, Math.min(1, -slide.get() / 24)) }));
  const word = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, (slide.get() - room * 0.55) / (room * 0.4))),
    transform: [{ translateX: -Math.max(0, slide.get() - room) * pull.get() }],
  }));
  const leftWord = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, (-slide.get() - room * 0.55) / (room * 0.4))),
    transform: [{ translateX: Math.max(0, -slide.get() - room) * pull.get() }],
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
          <Animated.View style={[styles.red, flush && styles.inset, { pointerEvents: at > 0 ? 'auto' : 'none' }, red]} aria-hidden={at <= 0}>
            <Pressable style={styles.touch} onPress={erase} accessibilityRole="button" accessibilityLabel={label}>
              <Animated.Text style={[styles.word, word]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                {said}
              </Animated.Text>
            </Pressable>
          </Animated.View>
          {other && (
            <Animated.View style={[styles.red, styles.left, flush && styles.insetLeft, { backgroundColor: other.color, pointerEvents: at < 0 ? 'auto' : 'none' }, left]} aria-hidden={at >= 0}>
              <Pressable style={[styles.touch, styles.start]} onPress={act} accessibilityRole="button" accessibilityLabel={other.label}>
                <Animated.Text style={[styles.word, leftWord]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                  {other.word}
                </Animated.Text>
              </Pressable>
            </Animated.View>
          )}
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
  red: { position: 'absolute', right: 0, top: 0, bottom: 0, borderRadius: 16, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: colors.danger },
  touch: { flex: 1, justifyContent: 'center', alignItems: 'flex-end' },
  inset: { right: GAP, top: 6, bottom: 6 },
  left: { right: 'auto', left: 0 },
  insetLeft: { left: GAP, top: 6, bottom: 6 },
  start: { alignItems: 'flex-start' },
  word: { width: BUTTON, textAlign: 'center', fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onColor },
}));
