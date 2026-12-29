import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Blur } from '@/components/glass';
import { Pressable } from '@/components/pressable';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { floating, GLIDE, SNAP, themed, TIME } from '@/theme';
import { LINE, PAD, Shade, type Box, type Room, type Spot } from './drop';

export type Frame = { x: number; y: number; width: number; height: number };
/** O dedo de quem segurou e ainda não soltou. */
export type Finger = Spot & { on: boolean };

/** O que se soltou da lista. */
export type Lifted = {
  /** Onde estava. O cartão sai daí e volta para aí. */
  frame: Frame;
  /** Largura em que foi desenhado na lista. */
  width: number;
  radius: number;
  /** Só a foto ou o mapa: sem fundo, o de baixo aparece até ela carregar. */
  bare?: boolean;
  /** Forma própria, como a pasta: sem fundo, sem sombra e sem cortar os cantos. */
  loose?: boolean;
  /** Mexer o dedo leva a coisa embora, em vez de escolher uma opção. */
  carried?: boolean;
  finger: SharedValue<Finger>;
  preview: ReactNode;
  /** Já está desenhado por cima: o de baixo pode sumir. */
  onReady: () => void;
};

/** Espaço entre o cartão e as opções. */
const GAP = 12;
const CARD_RADIUS = 24;
/** Quanto puxar para o cartão voltar para a lista. */
const LET_GO = 120;
/** Quanto escorregar o dedo para ele começar a escolher. */
const SLIDE = 12;

/** Onde o cartão e as opções cabem juntos: perto de onde o post estava, e sempre inteiros na tela. */
export function placeLift(frame: Frame, height: number, menu: number, room: Room) {
  const card = Math.min(height, room.bottom - room.top - menu - GAP);
  return { height: card, top: Math.max(room.top, Math.min(frame.y, room.bottom - card - menu - GAP)) };
}

type Props = {
  lifted: Lifted;
  room: Room;
  menu: { width: number; height: number; left: number };
  /** Lugar das opções, para o menu saber onde nascer. */
  onPlace: (box: Box, born: Spot) => void;
  leave: SharedValue<number>;
  hover: SharedValue<number>;
  options: number;
  /** O que o toque no cartão faz. */
  label: string;
  onPick: (index: number) => void;
  onOpen: () => void;
  onClose: () => void;
  children: ReactNode;
};

/**
 * O que se levantou da lista: vira um cartão, e as opções chegam com ele, logo embaixo.
 * Puxar encolhe os dois juntos, como elástico; puxar mais devolve o post. Quem ainda não soltou o dedo pode escorregar até uma opção.
 */
export function Lift({ lifted, room, menu, onPlace, leave, hover, options, label, onPick, onOpen, onClose, children }: Props) {
  const styles = useStyles();
  const { frame, width: drawn, finger, preview, radius, bare, loose, carried, onReady } = lifted;
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const open = useSharedValue(0);
  const drag = useSharedValue<Spot>({ x: 0, y: 0 });
  const place = useSharedValue<{ top: number; height: number } | null>(null);
  const top = useSharedValue(frame.y);
  const tall = useSharedValue(frame.height);
  const [placed, setPlaced] = useState<{ top: number; height: number } | null>(null);
  const dragged = useSharedValue(false);

  // O conteúdo é desenhado na largura que tinha na lista e só encolhe ou cresce: nenhuma palavra muda de linha no caminho.
  const first = frame.width / drawn;
  const widest = (room.right - room.left) / drawn;
  // A foto cresce até onde cabe inteira, com as opções embaixo. O post pode ser cortado: ele continua ao abrir.
  const size = bare ? Math.min(widest, (room.bottom - room.top - menu.height - GAP) / (frame.height / first)) : widest;
  const right = menu.left > room.left + 1;
  const left = right ? room.right - drawn * size : room.left;

  useEffect(() => {
    if (!placed) return;
    onReady();
    open.set(reduce ? withTiming(1, { duration: TIME.fade }) : withSpring(1, SNAP));
    // Só na primeira vez: se o cartão crescer com as respostas, ele já está aberto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed !== null]);

  const measure = (height: number) => {
    const next = placeLift(frame, height * size, menu.height, room);
    if (placed && Math.abs(placed.height - next.height) < 1 && Math.abs(placed.top - next.top) < 1) return;
    const fresh = placed === null;
    top.set(fresh || reduce ? next.top : withSpring(next.top, GLIDE));
    tall.set(fresh || reduce ? next.height : withSpring(next.height, GLIDE));
    place.set(next);
    setPlaced(next);
    const under = next.top + next.height + GAP;
    onPlace({ left: menu.left, top: under, width: menu.width, height: menu.height }, { x: right ? room.right - 34 : room.left + 34, y: under });
  };

  const letGo = (far: boolean, picked: number) => {
    if (picked >= 0) {
      haptic.tap();
      onPick(picked);
    } else if (far) onClose();
  };
  /** A opção que está debaixo deste ponto. */
  const under = (p: Spot) => {
    'worklet';
    const at = place.get();
    if (!at || p.x < menu.left || p.x > menu.left + menu.width) return -1;
    const line = Math.floor((p.y - at.top - at.height - GAP - PAD) / LINE);
    return line >= 0 && line < options ? line : -1;
  };
  const back = () => {
    'worklet';
    drag.set(withSpring({ x: 0, y: 0 }, GLIDE));
  };

  // O mesmo dedo que segurou o post continua mandando depois que ele se solta.
  const from = useSharedValue<Spot | null>(null);
  useAnimatedReaction(
    () => finger.get(),
    (now, before) => {
      if (carried) return;
      if (now.on) {
        const start = from.get() ?? { x: now.x, y: now.y };
        if (!from.get()) from.set(start);
        const at = place.get();
        // As opções podem nascer debaixo do dedo parado: soltar sem mexer não escolhe nada.
        const chosen = hover.get() >= 0 || Math.hypot(now.x - start.x, now.y - start.y) > SLIDE ? under(now) : -1;
        if (chosen !== hover.get()) {
          hover.set(chosen);
          if (chosen >= 0) scheduleOnRN(haptic.select);
        }
        // Perto das opções o cartão fica quieto, para o dedo acertar.
        if (at && now.y > at.top + at.height) back();
        else drag.set({ x: now.x - start.x, y: now.y - start.y });
      } else if (before?.on) {
        const picked = hover.get();
        const far = Math.hypot(drag.get().x, drag.get().y) > LET_GO;
        hover.set(-1);
        if (!far || picked >= 0) back();
        scheduleOnRN(letGo, far, picked);
      }
    },
  );

  const settle = () => setTimeout(() => dragged.set(false), 60);
  const pull = Gesture.Pan()
    .minDistance(8)
    .onStart(() => dragged.set(true))
    .onUpdate((e) => drag.set({ x: e.translationX, y: e.translationY }))
    .onEnd((e) => {
      if (Math.hypot(e.translationX, e.translationY) > LET_GO || Math.hypot(e.velocityX, e.velocityY) > 1100) scheduleOnRN(onClose);
      else back();
    })
    // No navegador, soltar depois de arrastar ainda conta como clique.
    .onFinalize(() => scheduleOnRN(settle));
  const tapped = (run: () => void) => () => {
    if (!dragged.get()) run();
  };

  const behind = useAnimatedStyle(() => ({ opacity: Math.min(1, open.get()) * (1 - leave.get()) }));
  const group = useAnimatedStyle(() => {
    const { x, y } = drag.get();
    const stay = (1 - leave.get()) * (reduce ? 0 : 1);
    const far = Math.hypot(x, y);
    // Quanto mais longe, mais pesado: o elástico estica cada vez menos.
    const give = far > 0 ? ((far / (1 + far / 260)) * 0.45) / far : 0;
    return { transform: [{ translateX: x * give * stay }, { translateY: y * give * stay }, { scale: 1 - Math.min(0.3, far / 620) * stay }] };
  });
  const card = useAnimatedStyle(() => {
    const away = 1 - leave.get();
    const t = reduce ? 1 : open.get() * away;
    const between = (a: number, b: number) => a + (b - a) * t;
    const scale = between(first, size);
    return {
      height: Math.max(0, between(frame.height / first, tall.get() / size)),
      borderRadius: loose ? 0 : between(radius, CARD_RADIUS / size),
      // Voltando, ele se desfaz em cima do post, que já está lá embaixo.
      opacity: place.get() === null ? 0 : reduce ? open.get() * away : Math.min(1, away * 2.4),
      // O lugar também vai por aqui: mudar `left` e `top` a cada quadro faria o Android calcular a tela inteira de novo.
      transform: [{ translateX: between(frame.x, left) }, { translateY: between(frame.y, top.get()) }, { scale }],
    };
  });

  return (
    <GestureDetector gesture={pull}>
      <View style={styles.fill}>
        <Animated.View style={[StyleSheet.absoluteFill, behind]}>
          <Blur intensity={14} />
        </Animated.View>
        <Shade style={behind} />
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [window.width / 2, frame.y + frame.height / 2, 0] }, group]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={tapped(onClose)} accessibilityRole="button" accessibilityLabel="Fechar o menu" />
          <Animated.View style={[styles.card, bare && styles.bare, loose && styles.loose, { width: drawn }, card]}>
            <Pressable style={styles.fill} onPress={tapped(onOpen)} accessibilityRole="link" accessibilityLabel={label}>
              <View style={styles.preview} onLayout={(e) => measure(e.nativeEvent.layout.height)}>
                {preview}
              </View>
            </Pressable>
          </Animated.View>
          {placed && children}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const useStyles = themed(({ colors, shadow }) => ({
  fill: { flex: 1 },
  card: { position: 'absolute', left: 0, top: 0, overflow: 'hidden', transformOrigin: 'top left', backgroundColor: colors.lifted, ...floating(`0 22px 60px ${shadow(0.6)}`) },
  bare: { backgroundColor: 'transparent' },
  loose: { backgroundColor: 'transparent', boxShadow: 'none', overflow: 'visible' },
  /** Fica solto do cartão, que corta o que não cabe: assim dá para medir a altura inteira. */
  preview: { position: 'absolute', left: 0, right: 0, top: 0, pointerEvents: 'none' },
}));
