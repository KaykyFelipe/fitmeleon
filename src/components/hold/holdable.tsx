import { useEffect, useEffectEvent, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { themed, TIME, useTheme } from '@/theme';
import type { Spot } from './drop';
import type { Finger, Frame, Lifted } from './lift';
import type { Done, Opened } from './menu';

/** Tempo segurando até a coisa se soltar da lista. */
const HOLD = 300;
/** Quanto o dedo anda, ainda segurando, para a coisa ir junto em vez de só mostrar as opções. */
const CARRY = 16;

export type Row = {
  /** Abre as opções no ponto tocado, sem levantar nada. */
  menu: (e: GestureResponderEvent) => void;
  /** O toque curto. Depois de segurar, soltar o dedo não conta como toque. */
  tapped: (run?: () => void) => (() => void) | undefined;
};

/** Segurar e continuar arrastando leva a coisa para outro lugar da lista. */
export type Carry = {
  /** Quanto o dedo andou desde que pegou. */
  drag: SharedValue<number>;
  /** `y` é onde o dedo está, na janela. */
  onGrab: (y: number) => void;
  /** `done` é falso quando o celular interrompeu o gesto. */
  onRelease: (done: boolean) => void;
};

type Props = {
  /** Desligado, segurar não faz nada. */
  enabled?: boolean;
  /** O que o cartão levantado mostra. */
  preview: (width: number) => ReactNode;
  radius?: number;
  /** Forma própria, como a pasta: sem fundo nem sombra por trás. */
  loose?: boolean;
  /** Foto ou mapa: segurar em cima levanta só ele. */
  media?: { box: RefObject<ComponentRef<typeof View> | null>; radius: number; preview: (width: number) => ReactNode };
  carry?: Carry;
  menu: (opened: Opened, done: Done) => ReactNode;
  children: (row: Row) => ReactNode;
  style?: StyleProp<ViewStyle>;
};

export const frameOf = (box: ComponentRef<typeof View> | null | undefined) =>
  new Promise<Frame | null>((done) => (box ? box.measureInWindow((x, y, width, height) => done(width > 0 ? { x, y, width, height } : null)) : done(null)));

/** O jeito único de segurar no app: a coisa cresce debaixo do dedo, se solta da lista e abre as opções em um menu de vidro. */
export function Holdable({ enabled = true, preview, radius = 0, loose = false, media, carry, menu, children, style }: Props) {
  const { shadow } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const box = useRef<ComponentRef<typeof View>>(null);
  const press = useSharedValue(0);
  const finger = useSharedValue<Finger>({ x: 0, y: 0, on: false });
  const start = useSharedValue<Spot>({ x: 0, y: 0 });
  const carrying = useSharedValue(false);
  const held = useSharedValue(false);
  const [open, setOpen] = useState<Opened | null>(null);
  const [away, setAway] = useState(false);
  const [real, setReal] = useState(0);
  const [grab, setGrab] = useState<Spot | null>(null);
  const drag = carry?.drag;

  const lift = useEffectEvent(async ({ x, y }: Spot) => {
    haptic.tap();
    const [row, picture] = await Promise.all([frameOf(box.current), frameOf(media?.box.current)]);
    if (!row || carrying.get()) return;
    // Ele já cresceu um pouco debaixo do dedo: o desenho do cartão usa a largura de verdade, senão o texto quebraria em outro lugar.
    const grown = real > 0 ? row.width / real : 1;
    const at = (frame: Frame) => ({ frame, width: Math.round(frame.width / grown) });
    const inside = picture && x >= picture.x && x <= picture.x + picture.width && y >= picture.y && y <= picture.y + picture.height;
    const lifted: Lifted =
      media && picture && inside
        ? { ...at(picture), radius: media.radius, bare: true, finger, preview: media.preview(at(picture).width), onReady: () => {} }
        : { ...at(row), radius, loose, carried: carry !== undefined, finger, preview: preview(at(row).width), onReady: () => setAway(true) };
    setOpen({ spot: { x, y }, lifted });
  });
  useEffect(() => {
    if (grab) void lift(grab);
  }, [grab]);
  const release = () => setTimeout(() => held.set(false), 60);
  const take = (y: number) => {
    setOpen((o) => o && { ...o, dropped: true });
    setAway(false);
    carry?.onGrab(y);
  };
  const leave = (done: boolean) => carry?.onRelease(done);

  const hold = Gesture.Pan()
    .enabled(enabled)
    .activateAfterLongPress(HOLD)
    .shouldCancelWhenOutside(false)
    // Só depois de um instante, para nada se mexer quando a pessoa está só rolando.
    .onBegin(() => press.set(withDelay(TIME.touch, withTiming(1, { duration: HOLD - TIME.touch }))))
    .onStart((e) => {
      const at = { x: e.absoluteX, y: e.absoluteY };
      finger.set({ ...at, on: true });
      start.set(at);
      carrying.set(false);
      held.set(true);
      scheduleOnRN(setGrab, at);
    })
    .onUpdate((e) => {
      finger.set({ x: e.absoluteX, y: e.absoluteY, on: true });
      if (!drag) return;
      const from = start.get();
      if (!carrying.get() && Math.hypot(e.absoluteX - from.x, e.absoluteY - from.y) > CARRY) {
        carrying.set(true);
        drag.set(0);
        start.set({ x: e.absoluteX, y: e.absoluteY });
        scheduleOnRN(take, e.absoluteY);
      } else if (carrying.get()) drag.set(e.absoluteY - from.y);
    })
    .onFinalize((_, done) => {
      finger.set({ x: finger.get().x, y: finger.get().y, on: false });
      press.set(withTiming(0, { duration: TIME.fade }));
      if (carrying.get()) scheduleOnRN(leave, done);
      carrying.set(false);
      scheduleOnRN(release);
    });

  const raised = useAnimatedStyle(() => ({ transform: [{ scale: reduce ? 1 : 1 + press.get() * 0.022 }], zIndex: press.get() > 0 ? 1 : 0 }));
  const lit = useAnimatedStyle(() => ({ opacity: press.get(), borderRadius: Math.max(radius, press.get() * 18) }));

  return (
    <>
      <GestureDetector gesture={hold} touchAction="pan-y">
        <Animated.View ref={box} onLayout={(e) => setReal(e.nativeEvent.layout.width)} style={[style, raised, away && styles.away]} collapsable={false}>
          {!loose && <Animated.View style={[StyleSheet.absoluteFill, styles.glow, { boxShadow: `0 10px 34px ${shadow(0.7)}` }, lit]} />}
          {children({
            menu: (e) => setOpen({ spot: { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY } }),
            tapped: (run) => run && (() => !held.get() && run()),
          })}
        </Animated.View>
      </GestureDetector>
      {/* Fora da área de toque: o que se toca nele não conta como toque na lista. */}
      {open && menu(open, { onLeave: () => setAway(false), onClosed: () => setOpen(null) })}
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  away: { opacity: 0 },
  glow: { backgroundColor: colors.lifted, pointerEvents: 'none' },
}));
