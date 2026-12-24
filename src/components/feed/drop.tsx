import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';

import { Glass } from '@/components/glass';
import type { IconName } from '@/components/onboarding/controls';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fonts, GLIDE, SNAP, themed, TIME, useTheme } from '@/theme';

/** Um ponto da tela. */
export type Spot = { x: number; y: number };
export type Box = { left: number; top: number; width: number; height: number };
export type Room = { left: number; top: number; right: number; bottom: number };
export type Option = { label: string; icon: IconName; danger?: boolean; onPress: () => void };

export const MENU_WIDTH = 236;
export const LINE = 48;
export const PAD = 8;
/** De que tamanho o menu parte. */
const START = 0.5;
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
  /** De onde o menu cresce e onde ele assenta. */
  born: Spot;
  box: Box;
  /** De 0 a 1 enquanto o menu fecha: ele volta para onde nasceu. */
  leave: SharedValue<number>;
  /** De 0 a 1 quando o menu vira a pergunta, no meio da tela. */
  stage: SharedValue<number>;
  /** A opção debaixo do dedo de quem ainda não soltou a tela, ou -1. */
  hover: SharedValue<number>;
  onPick: (index: number) => void;
  /** A pergunta em que o menu se transforma. */
  question: ReactNode;
};

// Fica fora da animação de propósito: escrita dentro dela, o otimizador do React a tira de lá e o app fecha no celular.
function between(a: number, b: number, t: number) {
  'worklet';
  return a + (b - a) * t;
}

/** O menu de vidro: cresce do ponto tocado e assenta na hora. Ao excluir, o mesmo vidro corre para o meio da tela e vira a pergunta. */
export function Drop({ options, born, box, leave, stage, hover, onPick, question }: Props) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const show = useSharedValue(0);
  const asked = useSharedValue(0);

  useEffect(() => {
    show.set(reduce ? withTiming(1, { duration: TIME.fade }) : withSpring(1, SNAP));
  }, [reduce, show]);

  const shape = useAnimatedStyle(() => {
    const away = 1 - leave.get();
    const s = stage.get();
    // Já no meio da tela, a pergunta não volta para o ponto tocado: só some no lugar.
    const size = reduce ? 1 : show.get() * (away + (1 - away) * s);
    const middle = { left: (window.width - CONFIRM_WIDTH) / 2, top: (window.height - asked.get()) / 2 };
    return {
      left: between(box.left, middle.left, s),
      top: between(box.top, middle.top, s),
      width: between(box.width, CONFIRM_WIDTH, s),
      height: between(box.height, asked.get(), s),
      borderRadius: between(RADIUS, CONFIRM_RADIUS, s),
      // O vidro do iPhone não clareia aos poucos: ele entra inteiro, pequeno, e quem clareia é o que está escrito nele.
      opacity: (reduce ? show.get() : show.get() > 0 ? 1 : 0) * away,
      transform: [{ scale: between(START, 1, size) }],
    };
  });
  const list = useAnimatedStyle(() => ({ opacity: Math.min(1, show.get() * 1.3) * (1 - Math.min(1, stage.get() * 2.5)) }));
  const ask = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, stage.get() * 2 - 0.8)) }));

  return (
    <Animated.View style={[styles.box, { transformOrigin: [born.x - box.left, born.y - box.top, 0] }, shape]} accessibilityViewIsModal>
      <Glass radius={question ? CONFIRM_RADIUS : RADIUS} />
      <Animated.View style={[styles.list, list, { pointerEvents: question ? 'none' : 'auto' }]} aria-hidden={question !== null}>
        {options.map((o, i) => (
          <Line key={o.label} option={o} index={i} hover={hover} onPress={() => onPick(i)} />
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
    </Animated.View>
  );
}

function Line({ option, index, hover, onPress }: { option: Option; index: number; hover: SharedValue<number>; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const tint = option.danger ? colors.danger : colors.text;
  const lit = useAnimatedStyle(() => ({ opacity: withTiming(hover.get() === index ? 1 : 0, { duration: TIME.touch }) }));
  return (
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
  );
}

/** Escurece o que está atrás. Não recebe toque: apagado, o iPhone o ignoraria. */
export const Shade = ({ style }: { style: ComponentProps<typeof Animated.View>['style'] }) => {
  const styles = useStyles();
  return <Animated.View style={[StyleSheet.absoluteFill, styles.shade, style]} />;
};

const useStyles = themed(({ colors, shadow }) => ({
  box: { position: 'absolute', overflow: 'hidden', borderWidth: 1, borderColor: colors.hairline, boxShadow: `0 16px 46px ${shadow(0.65)}` },
  list: { position: 'absolute', left: -1, top: -1, width: MENU_WIDTH, paddingVertical: PAD },
  option: { height: LINE, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20 },
  pressed: { backgroundColor: colors.veil },
  label: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16 },
  question: { position: 'absolute', left: -1, top: -1, width: CONFIRM_WIDTH },
  shade: { backgroundColor: colors.shade, pointerEvents: 'none' },
}));
