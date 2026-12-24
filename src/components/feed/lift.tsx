import { BlurView } from 'expo-blur';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { GLIDE, ignite, TIME } from '@/theme';
import { LINE, PAD, Shade, Thread, type Box, type Room, type Spot } from './drop';

export type Frame = { x: number; y: number; width: number; height: number };
/** O dedo de quem segurou o post e ainda não soltou. */
export type Finger = Spot & { on: boolean };

/** O que se soltou da lista. */
export type Lifted = {
  /** Onde estava. O cartão sai daí e volta para aí. */
  frame: Frame;
  /** Largura em que foi desenhado na lista. */
  width: number;
  radius: number;
  finger: SharedValue<Finger>;
  preview: ReactNode;
  /** Já está desenhado por cima: o de baixo pode sumir. */
  onReady: () => void;
};

/** Espaço entre o cartão e as opções, onde corre o fio de luz. */
export const THREAD = 16;
const CARD_RADIUS = 24;
/** Quanto puxar para o cartão voltar para a lista. */
const LET_GO = 120;

/** Onde o cartão e as opções cabem juntos: perto de onde o post estava, e sempre inteiros na tela. */
export function placeLift(frame: Frame, height: number, menu: number, room: Room) {
  const card = Math.min(height, room.bottom - room.top - menu - THREAD);
  return { height: card, top: Math.max(room.top, Math.min(frame.y, room.bottom - card - menu - THREAD)) };
}

type Props = {
  lifted: Lifted;
  color: string;
  room: Room;
  menu: { width: number; height: number; left: number };
  /** Lugar das opções, para o menu saber onde nascer. */
  onPlace: (box: Box, born: Spot) => void;
  leave: SharedValue<number>;
  stage: SharedValue<number>;
  hover: SharedValue<number>;
  options: number;
  onPick: (index: number) => void;
  onOpen: () => void;
  onClose: () => void;
  children: ReactNode;
};

/**
 * O post levantado da lista: vira um cartão com o contorno aceso, e as opções saem de baixo dele, penduradas por um fio de luz.
 * Puxar encolhe os dois juntos, como elástico; puxar mais devolve o post. Quem ainda não soltou o dedo pode escorregar até uma opção.
 */
export function Lift({ lifted, color, room, menu, onPlace, leave, stage, hover, options, onPick, onOpen, onClose, children }: Props) {
  const { frame, width: drawn, finger, preview, radius, onReady } = lifted;
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const open = useSharedValue(0);
  const rim = useSharedValue(0);
  const thread = useSharedValue(0);
  const drag = useSharedValue<Spot>({ x: 0, y: 0 });
  const place = useSharedValue<{ top: number; height: number } | null>(null);
  const top = useSharedValue(frame.y);
  const tall = useSharedValue(frame.height);
  const [placed, setPlaced] = useState<{ top: number; height: number } | null>(null);
  const dragged = useSharedValue(false);

  // O conteúdo é desenhado na largura que tinha na lista e só encolhe ou cresce: nenhuma palavra muda de linha no caminho.
  const width = room.right - room.left;
  const size = width / drawn;
  const first = frame.width / drawn;

  useEffect(() => {
    if (!placed) return;
    onReady();
    if (reduce) {
      open.set(withTiming(1, { duration: TIME.fade }));
      rim.set(1);
      thread.set(1);
      return;
    }
    open.set(withSpring(1, GLIDE));
    rim.set(withDelay(TIME.touch, ignite()));
    thread.set(withDelay(TIME.touch, withTiming(1, { duration: TIME.fade })));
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
    const under = next.top + next.height + THREAD;
    onPlace({ left: menu.left, top: under, width: menu.width, height: menu.height }, { x: threadX, y: under - 4 });
  };
  const right = menu.left > room.left + 1;
  const threadX = right ? room.right - 34 : room.left + 34;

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
    const line = Math.floor((p.y - at.top - at.height - THREAD - PAD) / LINE);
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
      if (now.on) {
        const start = from.get() ?? { x: now.x, y: now.y };
        if (!from.get()) from.set(start);
        const at = place.get();
        const chosen = under(now);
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
      left: between(frame.x, room.left),
      top: between(frame.y, top.get()),
      height: Math.max(0, between(frame.height / first, tall.get() / size)),
      borderRadius: between(radius, CARD_RADIUS / size),
      // Voltando, ele se desfaz em cima do post, que já está lá embaixo.
      opacity: place.get() === null ? 0 : reduce ? open.get() * away : Math.min(1, away * 2.4),
      transform: [{ scale }],
    };
  });
  const light = useAnimatedStyle(() => ({ opacity: rim.get() * (1 - leave.get()) * (1 - stage.get()) }));
  const line = useAnimatedStyle(() => ({ top: top.get() + tall.get(), opacity: 1 - Math.max(leave.get(), stage.get()) }));

  return (
    <GestureDetector gesture={pull}>
      <View style={styles.fill}>
        <Animated.View style={[StyleSheet.absoluteFill, behind]}>
          {/* O desfoque do Android não alcança o que está atrás de uma janela: lá, o fundo só escurece. */}
          {Platform.OS !== 'android' && <BlurView style={StyleSheet.absoluteFill} intensity={14} tint="dark" />}
        </Animated.View>
        <Shade style={behind} />
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [window.width / 2, frame.y + frame.height / 2, 0] }, group]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={tapped(onClose)} accessibilityRole="button" accessibilityLabel="Fechar o menu" />
          <Animated.View style={[styles.card, { width: drawn }, card]}>
            <Pressable style={styles.fill} onPress={tapped(onOpen)} accessibilityRole="link" accessibilityLabel="Abrir o post">
              <View style={styles.preview} onLayout={(e) => measure(e.nativeEvent.layout.height)}>
                {preview}
              </View>
            </Pressable>
            <Animated.View style={[StyleSheet.absoluteFill, styles.rim, { borderColor: color, borderRadius: CARD_RADIUS / size, boxShadow: `inset 0 0 16px ${color}55` }, light]} />
          </Animated.View>
          <Animated.View style={[styles.thread, { left: threadX - 1 }, line]}>
            <Thread color={color} show={thread} />
          </Animated.View>
          {placed && children}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { position: 'absolute', overflow: 'hidden', transformOrigin: 'top left', backgroundColor: '#131518', boxShadow: '0 22px 60px rgba(0, 0, 0, 0.6)' },
  /** Fica solto do cartão, que corta o que não cabe: assim dá para medir a altura inteira. */
  preview: { position: 'absolute', left: 0, right: 0, top: 0, pointerEvents: 'none' },
  rim: { borderWidth: 1.5, pointerEvents: 'none' },
  thread: { position: 'absolute', height: THREAD, pointerEvents: 'none' },
});
