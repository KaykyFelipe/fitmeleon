import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, useAnimatedReaction, useAnimatedStyle, useFrameCallback, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { colors, fonts, mix } from '@/theme';
import { count } from '@/workouts/describe';
import { madeSets, type LiveItem } from '@/workouts/live';
import { Thumb } from '../exercise-picker';

/** Quanto segurar o nome do exercício para ele sair do lugar. */
export const HOLD_MS = 320;
const ROW = 70;
const PITCH = ROW + 8;
/** Perto da borda, a lista anda sozinha. */
const EDGE = 76;
/** Pontos por milissegundo com o dedo na borda. */
const SPEED = 0.7;
const DROP_MS = 170;

type HoldProps = {
  /** Quanto o dedo andou desde que pegou o exercício. */
  drag: SharedValue<number>;
  /** `y` é onde o dedo está, a partir do alto da área que se segura. */
  onGrab: (y: number) => void;
  /** `done` é falso quando o celular interrompeu o gesto: nada muda de lugar. */
  onRelease: (done: boolean) => void;
  children: ReactNode;
};

/** Segurar pega o exercício; arrastar, sem soltar, leva para outro lugar. */
export function HoldToMove({ drag, onGrab, onRelease, children }: HoldProps) {
  const pan = Gesture.Pan()
    .activateAfterLongPress(HOLD_MS)
    .onStart((e) => {
      drag.set(0);
      scheduleOnRN(onGrab, e.y);
    })
    .onUpdate((e) => {
      drag.set(e.translationY);
    })
    .onEnd((_, done) => {
      scheduleOnRN(onRelease, done);
    });
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <View style={styles.flex}>{children}</View>
    </GestureDetector>
  );
}

/** O exercício que está na mão. `y` é o dedo, a partir do alto da lista. */
export type Held = { item: number; y: number; released: 'done' | 'canceled' | null };

type Props = { items: LiveItem[]; held: Held; drag: SharedValue<number>; color: string; clock: SharedValue<number>; onDone: (to: number) => void };

const progress = (item: LiveItem) => {
  const made = madeSets(item).length;
  return made === item.sets.length ? 'Feito' : `${item.skipped ? 'Pulado · ' : ''}${made} de ${count(item.sets.length, 'série', 'séries')}`;
};

/** Enquanto um exercício está na mão, os cartões viram linhas baixas, para a lista inteira caber perto do dedo. */
export function Reorder({ items, held, drag, color, clock, onDone }: Props) {
  const reduce = useReduceMotion();
  const { item, y, released } = held;
  const [to, setTo] = useState(item);
  const area = useSharedValue(0);
  // A lista abre com o exercício debaixo do dedo, mesmo que as linhas de cima fiquem fora da tela.
  const scroll = useSharedValue(item * PITCH + ROW / 2 - y);
  /** De 0, na mão, a 1, encaixado. */
  const drop = useSharedValue(0);
  const size = items.length;

  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (drop.get() > 0) return;
    const moved = drag.get();
    const finger = y + moved;
    const now = scroll.get();
    const step = SPEED * Math.min(32, timeSincePreviousFrame ?? 16);
    // Só depois de o dedo andar: quem segura perto da borda ainda não pediu nada.
    if (moved < -8 && finger < EDGE) scroll.set(Math.max(Math.min(now, 0), now - step * Math.min(1, (EDGE - finger) / EDGE)));
    const low = finger - (area.get() - EDGE);
    if (moved > 8 && low > 0) scroll.set(Math.min(Math.max(now, size * PITCH - area.get()), now + step * Math.min(1, low / EDGE)));
  });

  const land = (slot: number) => {
    setTo(slot);
    haptic.select();
  };
  useAnimatedReaction(
    () => Math.min(size - 1, Math.max(0, Math.round((scroll.get() + y + drag.get() - ROW / 2) / PITCH))),
    (slot, before) => {
      if (before !== null && slot !== before && drop.get() === 0) scheduleOnRN(land, slot);
    },
  );

  const target = released === 'canceled' ? item : to;
  const settle = useEffectEvent(() => {
    const done = () => onDone(target);
    drop.set(
      withTiming(1, { duration: reduce ? 1 : DROP_MS }, () => {
        scheduleOnRN(done);
      }),
    );
  });
  useEffect(() => {
    if (released) settle();
  }, [released]);

  const list = useAnimatedStyle(() => ({ transform: [{ translateY: -scroll.get() }] }));
  const hand = useAnimatedStyle(() => {
    const top = scroll.get() + y + drag.get() - ROW / 2;
    const k = drop.get();
    return { transform: [{ translateY: top + (target * PITCH - top) * k }, { scale: 1.03 - 0.03 * k }] };
  });

  return (
    <Animated.View
      entering={reduce ? undefined : FadeIn.duration(120)}
      style={styles.cover}
      onLayout={(e) => area.set(e.nativeEvent.layout.height)}
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${items[item].name}: lugar ${target + 1} de ${size}`}>
      <Animated.View style={[styles.list, list]}>
        {items.map((one, i) => {
          const mine = i === item;
          // Sem o que está na mão, os outros se fecham; o lugar onde ele vai cair fica aberto.
          const rest = i > item ? i - 1 : i;
          const slot = mine ? target : rest >= target ? rest + 1 : rest;
          return (
            <Animated.View
              key={i}
              style={[
                styles.row,
                { borderColor: mix(color, colors.background, 0.72) },
                mine
                  ? [styles.held, { borderColor: color, backgroundColor: mix(color, colors.background, 0.7) }, hand]
                  : [{ transform: [{ translateY: slot * PITCH }] }, !reduce && { transitionProperty: 'transform', transitionDuration: 160 }],
              ]}>
              <Text style={[styles.order, mine && styles.lit]} maxFontSizeMultiplier={1.1}>
                {slot + 1}
              </Text>
              <Thumb name={one.name} color={color} clock={clock} />
              <View style={styles.flex}>
                <Text style={styles.name} numberOfLines={2} maxFontSizeMultiplier={1.1}>
                  {one.name}
                </Text>
                <Text style={styles.text} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                  {progress(one)}
                </Text>
              </View>
              <MaterialCommunityIcons name="drag-horizontal-variant" size={24} color={mine ? colors.text : colors.textSecondary} />
            </Animated.View>
          );
        })}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  /** Por cima dos cartões, que continuam montados: é um deles que segura o gesto. */
  cover: { ...StyleSheet.absoluteFill, overflow: 'hidden', backgroundColor: colors.background },
  list: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  row: {
    position: 'absolute', left: 12, right: 12, height: ROW, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 8,
    borderRadius: 22, borderWidth: 1.5, backgroundColor: '#131218',
  },
  held: { zIndex: 2, boxShadow: '0 10px 26px rgba(0, 0, 0, 0.55)' },
  order: { width: 20, textAlign: 'center', fontFamily: fonts.title, fontSize: 17, color: colors.textSecondary },
  lit: { color: colors.text },
  name: { fontFamily: fonts.title, fontSize: 16.5, lineHeight: 20, letterSpacing: -0.2, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
});
