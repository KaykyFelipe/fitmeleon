import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Fragment, useEffect, type ComponentProps, type ReactNode } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';

import { Glass } from '@/components/glass';
import type { IconName } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Tap } from '@/components/tap';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { floating, fonts, GLIDE, SNAP, themed, TIME, useTheme } from '@/theme';

/** Um ponto da tela. */
export type Spot = { x: number; y: number };
export type Box = { left: number; top: number; width: number; height: number };
export type Room = { left: number; top: number; right: number; bottom: number };
export type Option = {
  label: string;
  icon: IconName;
  danger?: boolean;
  /** Uma linha pequena embaixo do nome. */
  detail?: string;
  /** Começa outro assunto: um fio a separa da de cima. */
  apart?: boolean;
  onPress: () => void;
};
/** O alto do menu de um exercício: de quem é, e os botões lado a lado, que não o fecham. */
export type Top = { title: string; detail: string; buttons: { label: string; icon: IconName; disabled?: boolean; onPress: () => void }[] };

export const MENU_WIDTH = 236;
/** O menu com botões no alto. */
const WIDE = 272;
export const LINE = 48;
export const PAD = 8;
/** De que tamanho o menu parte. */
const START = 0.5;
const RADIUS = 26;
const CONFIRM_WIDTH = 304;
const CONFIRM_RADIUS = 34;

const DETAIL = 60;
/** O fio, com o respiro dos dois lados. */
const SPLIT = 9;
const HEAD = 48;
const BUTTONS = 74;

/** O tamanho do menu, para ele já nascer no lugar certo. */
export const menuSize = (options: Option[], top?: Top) => ({
  width: top ? WIDE : MENU_WIDTH,
  height:
    PAD * 2 + options.reduce((sum, o) => sum + (o.detail ? DETAIL : LINE) + (o.apart ? SPLIT : 0), 0) + (top ? HEAD + (top.buttons.length > 0 ? BUTTONS : 0) + SPLIT : 0),
});

/** Onde o menu dos três pontinhos cabe: por cima deles e para baixo ou, sem espaço, para cima. Sempre inteiro na tela. */
export function placeMenu(spot: Spot, { width, height }: { width: number; height: number }, room: Room): Box {
  const left = Math.min(Math.max(spot.x - width + 26, room.left), room.right - width);
  const down = spot.y - 16;
  const wanted = down + height <= room.bottom ? down : spot.y + 16 - height;
  return { left, top: Math.max(room.top, Math.min(wanted, room.bottom - height)), width, height };
}

type Props = {
  options: Option[];
  top?: Top;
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
  /** Altura do meio da pergunta, em parte da tela. Com teclado, ela fica mais para cima. */
  middle?: number;
};

// Fica fora da animação de propósito: escrita dentro dela, o otimizador do React a tira de lá e o app fecha no celular.
function between(a: number, b: number, t: number) {
  'worklet';
  return a + (b - a) * t;
}

/** O menu de vidro: cresce do ponto tocado e assenta na hora. Ao excluir, o mesmo vidro corre para o meio da tela e vira a pergunta. */
export function Drop({ options, top, born, box, leave, stage, hover, onPick, question, middle: at = 0.5 }: Props) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const show = useSharedValue(0);
  const asked = useSharedValue(0);

  useEffect(() => {
    show.set(reduce ? withTiming(1, { duration: TIME.fade }) : withSpring(1, SNAP));
  }, [reduce, show]);

  // O tamanho vai à parte e só muda quando vira a pergunta: junto do resto, faria o Android calcular a tela de novo a cada quadro.
  const span = useAnimatedStyle(() => ({ width: between(box.width, CONFIRM_WIDTH, stage.get()), height: between(box.height, asked.get(), stage.get()) }));
  const shape = useAnimatedStyle(() => {
    const away = 1 - leave.get();
    const s = stage.get();
    // Já no meio da tela, a pergunta não volta para o ponto tocado: só some no lugar.
    const size = reduce ? 1 : show.get() * (away + (1 - away) * s);
    const middle = { left: (window.width - CONFIRM_WIDTH) / 2, top: window.height * at - asked.get() / 2 };
    return {
      borderRadius: between(RADIUS, CONFIRM_RADIUS, s),
      // O vidro do iPhone não clareia aos poucos: ele entra inteiro, pequeno, e quem clareia é o que está escrito nele.
      opacity: (reduce ? show.get() : show.get() > 0 ? 1 : 0) * away,
      transform: [{ translateX: between(0, middle.left - box.left, s) }, { translateY: between(0, middle.top - box.top, s) }, { scale: between(START, 1, size) }],
    };
  });
  const list = useAnimatedStyle(() => ({ opacity: Math.min(1, show.get() * 1.3) * (1 - Math.min(1, stage.get() * 2.5)) }));
  const ask = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, stage.get() * 2 - 0.8)) }));

  return (
    <Animated.View style={[styles.box, { left: box.left, top: box.top, transformOrigin: [born.x - box.left, born.y - box.top, 0] }, span, shape]} accessibilityViewIsModal>
      <Glass radius={question ? CONFIRM_RADIUS : RADIUS} />
      <Animated.View style={[styles.list, { width: box.width }, list, { pointerEvents: question ? 'none' : 'auto' }]} aria-hidden={question !== null}>
        {top && <Head {...top} />}
        {options.map((o, i) => (
          <Fragment key={o.label}>
            {o.apart && <View style={styles.split} />}
            <Line option={o} index={i} hover={hover} onPress={() => onPick(i)} />
          </Fragment>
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

/** De quem são as opções e, lado a lado, os botões que dá para tocar várias vezes. */
function Head({ title, detail, buttons }: Top) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <>
      <View style={styles.head} accessible accessibilityRole="header" accessibilityLiveRegion="polite">
        <Text style={styles.headTitle} numberOfLines={1} maxFontSizeMultiplier={1.1}>
          {title}
        </Text>
        <Text style={styles.detail} numberOfLines={1} maxFontSizeMultiplier={1.1}>
          {detail}
        </Text>
      </View>
      {buttons.length > 0 && (
        <View style={styles.buttons}>
          {buttons.map((b) => (
            <Pressable
              key={b.label}
              style={({ pressed }) => [styles.button, pressed && styles.held, b.disabled && styles.off]}
              disabled={b.disabled}
              onPress={() => {
                haptic.tap();
                b.onPress();
              }}
              accessibilityRole="button">
              <MaterialCommunityIcons name={b.icon} size={22} color={colors.text} />
              <Text style={styles.buttonText} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                {b.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.split} />
    </>
  );
}

function Line({ option, index, hover, onPress }: { option: Option; index: number; hover: SharedValue<number>; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const tint = option.danger ? colors.danger : colors.text;
  const lit = useAnimatedStyle(() => ({ opacity: withTiming(hover.get() === index ? 1 : 0, { duration: TIME.touch }) }));
  return (
    <Pressable
      style={({ pressed }) => [styles.option, option.detail ? styles.tall : null, pressed && styles.pressed]}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      accessibilityRole="menuitem">
      <Animated.View style={[StyleSheet.absoluteFill, styles.pressed, lit]} />
      <MaterialCommunityIcons name={option.icon} size={21} color={tint} />
      <View style={styles.fill}>
        <Text style={[styles.label, { color: tint }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {option.label}
        </Text>
        {option.detail && (
          <Text style={styles.detail} numberOfLines={1} maxFontSizeMultiplier={1.1}>
            {option.detail}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

/** A pergunta de um menu, com as duas respostas lado a lado. Com um campo no meio, ela serve também para escrever. */
export function Question({ title, text, yes, danger = false, disabled = false, onYes, onNo, children }: {
  title: string;
  text?: string;
  yes: string;
  danger?: boolean;
  disabled?: boolean;
  onYes: () => void;
  onNo: () => void;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.ask}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {text && <Text style={styles.text}>{text}</Text>}
      <View style={styles.middle}>{children}</View>
      <View style={styles.answers}>
        <View style={styles.fill}>
          <Tap style={styles.answer} onPress={onNo}>
            <Text style={styles.answerText}>Cancelar</Text>
          </Tap>
        </View>
        <View style={styles.fill}>
          <Tap style={[styles.answer, disabled && styles.off]} onPress={onYes} disabled={disabled}>
            <Text style={[styles.answerText, danger && { color: colors.danger }]}>{yes}</Text>
          </Tap>
        </View>
      </View>
    </View>
  );
}

/** Escurece o que está atrás. Não recebe toque: apagado, o iPhone o ignoraria. */
export const Shade = ({ style }: { style: ComponentProps<typeof Animated.View>['style'] }) => {
  const styles = useStyles();
  return <Animated.View style={[StyleSheet.absoluteFill, styles.shade, style]} />;
};

const useStyles = themed(({ colors, shadow }) => ({
  box: { position: 'absolute', overflow: 'hidden', borderWidth: 1, borderColor: colors.hairline, ...floating(`0 16px 46px ${shadow(0.65)}`) },
  list: { position: 'absolute', left: -1, top: -1, paddingVertical: PAD },
  head: { height: HEAD, justifyContent: 'center', paddingHorizontal: 20 },
  headTitle: { fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  detail: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.soft },
  buttons: { height: BUTTONS, flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 6 },
  button: { flex: 1, borderRadius: 16, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: colors.veil },
  held: { opacity: 0.6 },
  buttonText: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.text },
  split: { height: 1, marginVertical: (SPLIT - 1) / 2, marginHorizontal: 20, backgroundColor: colors.hairline },
  option: { height: LINE, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20 },
  tall: { height: DETAIL },
  pressed: { backgroundColor: colors.veil },
  label: { fontFamily: fonts.bodyMedium, fontSize: 16 },
  question: { position: 'absolute', left: -1, top: -1, width: CONFIRM_WIDTH },
  fill: { flex: 1 },
  ask: { padding: 14, paddingTop: 22 },
  title: { fontFamily: fonts.title, fontSize: 17, lineHeight: 22, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, color: colors.soft, textAlign: 'center', marginTop: 6, paddingHorizontal: 18 },
  middle: { paddingTop: 22 },
  answers: { flexDirection: 'row', gap: 8 },
  answer: { height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veil },
  answerText: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  off: { opacity: 0.4 },
  shade: { backgroundColor: colors.shade, pointerEvents: 'none' },
}));
