import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';

import { Glass } from '@/components/glass';
import type { IconName } from '@/components/onboarding/controls';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fonts, GLIDE, themed, TIME, useTheme } from '@/theme';

/** Um ponto da tela. */
export type Spot = { x: number; y: number };
export type Box = { left: number; top: number; width: number; height: number };
export type Room = { left: number; top: number; right: number; bottom: number };
export type Option = { label: string; icon: IconName; danger?: boolean; onPress: () => void };

export const MENU_WIDTH = 236;
export const LINE = 48;
export const PAD = 8;
/** Tamanho da gota quando ela nasce. */
const BEAD = 20;
const RADIUS = 26;
const CONFIRM_WIDTH = 304;
const CONFIRM_RADIUS = 34;

export const menuHeight = (options: number) => options * LINE + PAD * 2;

/** Onde o menu dos três pontinhos cabe: por cima deles e para baixo ou, sem espaço, para cima. Sempre inteiro na tela. */
export function placeMenu(spot: Spot, height: number, room: Room): Box {
  const left = Math.min(Math.max(spot.x - MENU_WIDTH + 26, room.left), room.right - MENU_WIDTH);
  const down = spot.y - 16;
  const wanted = down + height <= room.bottom ? down : spot.y + 16 - height;
  return { left, top: Math.max(room.top, Math.min(wanted, room.bottom - height)), width: MENU_WIDTH, height };
}

type Props = {
  options: Option[];
  color: string;
  /** Onde a gota nasce e onde ela assenta. */
  born: Spot;
  box: Box;
  /** Espera antes de nascer: o cartão do post sai primeiro. */
  wait?: number;
  /** De 0 a 1 enquanto o menu fecha: a gota volta para onde nasceu. */
  leave: SharedValue<number>;
  /** De 0 a 1 quando o menu vira a pergunta, no meio da tela. */
  stage: SharedValue<number>;
  /** A opção debaixo do dedo de quem ainda não soltou a tela, ou -1. */
  hover: SharedValue<number>;
  onPick: (index: number) => void;
  /** A pergunta em que o menu se transforma. */
  question: ReactNode;
};

/**
 * O menu como uma gota de tinta: nasce na cor do post, estica, assenta, e a cor escorre até sobrar o vidro.
 * Ao excluir, a mesma gota corre para o meio da tela e vira a pergunta.
 */
// Fica fora da animação de propósito: escrita dentro dela, o otimizador do React a tira de lá e o app fecha no celular.
function between(a: number, b: number, t: number) {
  'worklet';
  return a + (b - a) * t;
}

export function Drop({ options, color, born, box, wait = 0, leave, stage, hover, onPick, question }: Props) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const tall = useSharedValue(reduce ? 1 : 0);
  const wide = useSharedValue(reduce ? 1 : 0);
  const seen = useSharedValue(reduce ? 0 : 1);
  const drain = useSharedValue(reduce ? 1 : 0);
  const asked = useSharedValue(0);

  useEffect(() => {
    if (reduce) {
      seen.set(withTiming(1, { duration: TIME.fade }));
      return;
    }
    // A altura vai na frente e passa um pouco; a largura vem atrás: é o que faz ela parecer líquida.
    tall.set(withDelay(wait, withSpring(1, GLIDE)));
    wide.set(withDelay(wait + 45, withSpring(1, GLIDE)));
    drain.set(withDelay(wait + 90, withTiming(1, { duration: TIME.swap })));
  }, [drain, reduce, seen, tall, wait, wide]);

  const shape = useAnimatedStyle(() => {
    const away = 1 - leave.get();
    const s = stage.get();
    // Virando pergunta, ela não volta a ser gota: só some no lugar.
    const back = reduce ? 1 : away + (1 - away) * s;
    const h = tall.get() * back;
    const w = wide.get() * back;
    const menu = {
      left: between(born.x - BEAD / 2, box.left, w),
      top: between(born.y - BEAD / 2, box.top, h),
      width: Math.max(BEAD * 0.6, between(BEAD, box.width, w)),
      height: Math.max(BEAD * 0.6, between(BEAD, box.height, h)),
    };
    const middle = { left: (window.width - CONFIRM_WIDTH) / 2, top: (window.height - asked.get()) / 2 };
    const width = between(menu.width, CONFIRM_WIDTH, s);
    const height = between(menu.height, asked.get(), s);
    const radius = between(between(60, RADIUS, Math.min(1, Math.min(h, w))), CONFIRM_RADIUS, s);
    return {
      left: between(menu.left, middle.left, s),
      top: between(menu.top, middle.top, s),
      width,
      height,
      borderRadius: Math.min(radius, width / 2, height / 2),
      opacity: Math.min(1, seen.get() * (tall.get() > 0 ? 1 : 0)) * (s > 0.5 || reduce ? away : Math.min(1, away * 3)),
      transform: [{ scale: reduce ? 1 : 1 - (1 - away) * s * 0.08 }],
    };
  });
  // A tinta desce mais rápido do que a gota cresce e some por baixo. No fim ela apaga: a pergunta é mais alta que o menu e a mostraria de novo.
  const paint = useAnimatedStyle(() => ({ opacity: Math.min(1, (1 - drain.get()) * 3), transform: [{ translateY: drain.get() * (box.height + 24) }] }));
  const list = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, stage.get() * 2.5) }));
  const ask = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, stage.get() * 2 - 0.8)) }));

  return (
    <Animated.View style={[styles.box, { borderColor: `${color}66` }, shape]} accessibilityViewIsModal>
      <Glass radius={question ? CONFIRM_RADIUS : RADIUS} />
      <Animated.View style={[styles.list, list, { pointerEvents: question ? 'none' : 'auto' }]} aria-hidden={question !== null}>
        {options.map((o, i) => (
          <Line key={o.label} option={o} index={i} tall={tall} hover={hover} onPress={() => onPick(i)} />
        ))}
      </Animated.View>
      {question && (
        <Animated.View
          style={[styles.question, ask]}
          onLayout={(e) => {
            const { height } = e.nativeEvent.layout;
            const first = asked.get() === 0;
            asked.set(height);
            if (first) stage.set(reduce ? 1 : withSpring(1, GLIDE));
          }}>
          {question}
        </Animated.View>
      )}
      <Animated.View style={[StyleSheet.absoluteFill, styles.paint, { backgroundColor: color, boxShadow: `0 -10px 18px ${color}` }, paint]} />
    </Animated.View>
  );
}

function Line({ option, index, tall, hover, onPress }: { option: Option; index: number; tall: SharedValue<number>; hover: SharedValue<number>; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const tint = option.danger ? colors.danger : colors.text;
  // Cada opção aparece quando a gota já passou por ela.
  const show = useAnimatedStyle(() => {
    const t = Math.max(0, Math.min(1, (tall.get() - 0.45 - index * 0.12) / 0.4));
    return { opacity: t, transform: [{ translateY: (1 - t) * -10 }] };
  });
  const lit = useAnimatedStyle(() => ({ opacity: withTiming(hover.get() === index ? 1 : 0, { duration: TIME.touch }) }));
  return (
    <Animated.View style={show}>
      <Pressable
        style={({ pressed }) => [styles.option, pressed && styles.pressed]}
        onPress={() => {
          haptic.tap();
          onPress();
        }}
        accessibilityRole="menuitem">
        <Animated.View style={[StyleSheet.absoluteFill, styles.pressed, lit]} />
        <MaterialCommunityIcons name={option.icon} size={21} color={tint} />
        <Text style={[styles.label, { color: tint }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {option.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

/** O fio de luz que liga o cartão do post às opções dele. */
export function Thread({ color, show }: { color: string; show: SharedValue<number> }) {
  const styles = useStyles();
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: Math.max(0, Math.min(1, show.get())) }] }));
  return <Animated.View style={[styles.thread, { backgroundColor: color, boxShadow: `0 0 10px ${color}` }, style]} />;
}

/** Escurece o que está atrás. Não recebe toque: apagado, o iPhone o ignoraria. */
export const Shade = ({ style }: { style: ComponentProps<typeof Animated.View>['style'] }) => {
  const styles = useStyles();
  return <Animated.View style={[StyleSheet.absoluteFill, styles.shade, style]} />;
};

const useStyles = themed(({ colors, shadow }) => ({
  box: { position: 'absolute', overflow: 'hidden', borderWidth: 1, boxShadow: `0 16px 46px ${shadow(0.65)}` },
  list: { position: 'absolute', left: -1, top: -1, width: MENU_WIDTH, paddingVertical: PAD },
  option: { height: LINE, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20 },
  pressed: { backgroundColor: colors.veil },
  label: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16 },
  question: { position: 'absolute', left: -1, top: -1, width: CONFIRM_WIDTH },
  paint: { pointerEvents: 'none' },
  thread: { width: 2.5, height: '100%', borderRadius: 2, transformOrigin: 'top' },
  shade: { backgroundColor: colors.shade, pointerEvents: 'none' },
}));
