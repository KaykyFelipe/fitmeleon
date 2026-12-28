import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, useAnimatedStyle, useFrameCallback, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fonts, mix, themed, useTheme } from '@/theme';
import { minutesText } from '@/workouts/cardio';
import { comboName, seriesOf } from '@/workouts/combos';
import { count, joinNames } from '@/workouts/describe';
import { madeSeries, type LiveItem } from '@/workouts/live';
import { Thumb } from '../thumb';

/** Quanto segurar o nome do exercício para ele sair do lugar. */
export const HOLD_MS = 320;
const ROW = 70;
const PITCH = ROW + 8;
/** Perto da borda, a lista anda sozinha. */
const EDGE = 76;
/** Pontos por milissegundo com o dedo na borda. */
const SPEED = 0.7;
const DROP_MS = 170;
/**
 * O dedo entre dois lugares, medido em linhas: a partir de `OVER` ele está em cima do vizinho, e parar ali junta os dois; depois de `PAST`
 * o vizinho sai da frente.
 */
const OVER = 0.32;
const PAST = 0.85;
/** Quem só está passando por cima não quer juntar. */
const DWELL_MS = 170;
const CHIP = 44;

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
  const styles = useStyles();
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

/** O que está na mão, um exercício ou um bi-set, pelo lugar na lista. `y` é o dedo, a partir do alto da lista. */
export type Held = { item: number; y: number; released: 'done' | 'canceled' | null };

/** Onde vai cair: no lugar `to` ou, para fazer juntos, em cima de `onto`. */
type Spot = { to: number; onto: number | null };

/** O que a lista mostra de cada exercício: o do treino ao vivo ou o da ficha. */
type Named = { name: string };

type Props<T extends Named> = {
  blocks: T[][];
  /** A linha de baixo do nome. */
  note: (block: T[]) => string;
  held: Held;
  /** Quais dá para fazer junto com o que está na mão. */
  joinable: boolean[];
  drag: SharedValue<number>;
  color: string;
  onDone: (to: number, onto: number | null) => void;
};

const nameOf = (block: Named[]) => block.map((e) => e.name).join(' + ');

/** No treino: quantas séries já foram ou, no cardio, quanto tempo é. */
export function progress(block: LiveItem[]) {
  const made = block.reduce((sum, e) => sum + madeSeries(e), 0);
  const all = block.reduce((sum, e) => sum + seriesOf(e.sets).length, 0);
  const timer = block[0].cardio;
  if (timer) return made === all ? 'Feito' : `${block[0].skipped ? 'Pulado · ' : ''}${minutesText(timer.goalS)}`;
  const text = made === all ? 'Feito' : `${block.every((e) => e.skipped) ? 'Pulado · ' : ''}${made} de ${count(all, 'série', 'séries')}`;
  return block.length > 1 ? `${comboName(block.length)} · ${text}` : text;
}

/**
 * Enquanto um exercício está na mão, os cartões viram linhas baixas, para a lista inteira caber perto do dedo. Entre dois, ele muda de lugar;
 * em cima de um, como quem junta dois apps em uma pasta, vira bi-set.
 */
export function Reorder<T extends Named>({ blocks, note, held, joinable, drag, color, onDone }: Props<T>) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const { item, y, released } = held;
  const [spot, setSpot] = useState<Spot>({ to: item, onto: null });
  const area = useSharedValue(0);
  // A lista abre com o exercício debaixo do dedo, mesmo que as linhas de cima fiquem fora da tela.
  const scroll = useSharedValue(item * PITCH + ROW / 2 - y);
  /** De 0, na mão, a 1, encaixado. */
  const drop = useSharedValue(0);
  const closing = useSharedValue(false);
  /** Em cima de alguém, o que está na mão puxa para o encaixe, para o nome do outro aparecer: de 0 a 1. */
  const nest = useSharedValue(0);
  /** O lugar aberto na lista, para que lado o dedo está em cima de um vizinho, desde quando, e se já parou nele. */
  const gap = useSharedValue(item);
  const side = useSharedValue(0);
  const since = useSharedValue(0);
  const ready = useSharedValue(false);
  const size = blocks.length;

  const land = (to: number, onto: number) => {
    setSpot({ to, onto: onto < 0 ? null : onto });
    haptic.select();
  };
  const settle = (to: number, onto: number) => {
    const end: Spot = { to, onto: onto < 0 ? null : onto };
    setSpot(end);
    const done = () => onDone(end.to, end.onto);
    drop.set(
      withTiming(1, { duration: reduce ? 1 : DROP_MS }, () => {
        scheduleOnRN(done);
      }),
    );
  };

  useFrameCallback(({ timeSincePreviousFrame, timestamp }) => {
    if (closing.get()) return;
    if (released === 'canceled') {
      closing.set(true);
      scheduleOnRN(settle, item, -1);
      return;
    }
    const moved = drag.get();
    const finger = y + moved;
    const now = scroll.get();
    const step = SPEED * Math.min(32, timeSincePreviousFrame ?? 16);
    // Só depois de o dedo andar: quem segura perto da borda ainda não pediu nada.
    if (moved < -8 && finger < EDGE) scroll.set(Math.max(Math.min(now, 0), now - step * Math.min(1, (EDGE - finger) / EDGE)));
    const low = finger - (area.get() - EDGE);
    if (moved > 8 && low > 0) scroll.set(Math.min(Math.max(now, size * PITCH - area.get()), now + step * Math.min(1, low / EDGE)));

    const at = Math.min(size - 1, Math.max(0, (scroll.get() + finger - ROW / 2) / PITCH));
    let to = gap.get();
    // Soltou no meio do caminho, sem parar em cima de ninguém: vale o lugar mais perto.
    if (released && !ready.get()) to = Math.round(at);
    /** Quem está na linha ao lado do lugar aberto. */
    const beside = (way: number) => {
      const rest = way > 0 ? to : to - 1;
      return rest >= item ? rest + 1 : rest;
    };
    if (released) {
      closing.set(true);
      scheduleOnRN(settle, to, ready.get() ? beside(side.get()) : -1);
      return;
    }
    let way = at > to ? 1 : -1;
    while (Math.abs(at - to) > (joinable[beside(way)] ? PAST : 0.5)) {
      to += way;
      way = at > to ? 1 : -1;
    }
    const over = joinable[beside(way)] && Math.abs(at - to) >= (ready.get() ? OVER - 0.1 : OVER) ? way : 0;
    if (over !== side.get() || to !== gap.get()) since.set(timestamp);
    const stopped = over !== 0 && timestamp - since.get() >= DWELL_MS;
    if (stopped !== ready.get()) nest.set(withTiming(stopped ? 1 : 0, { duration: 140 }));
    if (to !== gap.get() || stopped !== ready.get()) scheduleOnRN(land, to, stopped ? beside(way) : -1);
    gap.set(to);
    side.set(over);
    ready.set(stopped);
  });

  const { to, onto } = spot;
  /** Sem o que está na mão, os outros se fecham; o lugar onde ele vai cair fica aberto. */
  const slotOf = (i: number) => {
    const rest = i > item ? i - 1 : i;
    return rest >= to ? rest + 1 : rest;
  };
  /** Para fazer juntos, o outro fica em cima, e o da mão embaixo dele. */
  const upper = onto === null ? to : Math.min(to, slotOf(onto));
  const target = onto === null ? to : upper + 1;

  const list = useAnimatedStyle(() => ({ transform: [{ translateY: -scroll.get() }] }));
  const hand = useAnimatedStyle(() => {
    const top = scroll.get() + y + drag.get() - ROW / 2;
    const k = drop.get();
    const n = nest.get();
    // O encaixe é a metade de baixo do cartão que cresceu, com uma folga.
    const place = target * PITCH - 3 * n;
    return { transform: [{ translateY: top + (place - top) * Math.max(k, 0.6 * n) }, { scale: 1.03 - 0.07 * n - 0.03 * k * (1 - n) }] };
  });
  // Embaixo dos dois, sem sair da tela.
  const chip = useAnimatedStyle(() => ({ transform: [{ translateY: Math.min((upper + 2) * PITCH + 2 - scroll.get(), area.get() - CHIP - 8) }] }));

  return (
    <Animated.View
      entering={reduce ? undefined : FadeIn.duration(120)}
      style={styles.cover}
      onLayout={(e) => area.set(e.nativeEvent.layout.height)}
      accessibilityLiveRegion="polite"
      accessibilityLabel={
        onto === null
          ? `${nameOf(blocks[item])}: lugar ${to + 1} de ${size}`
          : `Solte para fazer juntos: ${joinNames([...blocks[onto], ...blocks[item]].map((e) => e.name))}`
      }>
      <Animated.View style={[styles.list, list]}>
        {blocks.map((block, i) => {
          const mine = i === item;
          const paired = i === onto;
          const slot = mine ? target : paired ? upper : slotOf(i);
          return (
            <Animated.View
              key={i}
              style={[
                styles.row,
                { borderColor: mix(color, colors.background, 0.72) },
                mine
                  ? [styles.held, { borderColor: color, backgroundColor: mix(color, colors.background, 0.7) }, hand]
                  : [
                      { transform: [{ translateY: slot * PITCH }] },
                      paired && [styles.paired, { borderColor: color, backgroundColor: mix(color, colors.background, 0.84) }],
                      !reduce && { transitionProperty: ['transform', 'height', 'backgroundColor'], transitionDuration: 160 },
                    ],
              ]}>
              <View style={styles.inside}>
                <Text style={[styles.order, mine && styles.lit]} maxFontSizeMultiplier={1.1}>
                  {slot + 1}
                </Text>
                <Thumb name={block[0].name} color={color} />
                <View style={styles.flex}>
                  <Text style={[styles.name, block.length > 1 && styles.names]} numberOfLines={2} maxFontSizeMultiplier={1.1}>
                    {nameOf(block)}
                  </Text>
                  <Text style={styles.text} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                    {note(block)}
                  </Text>
                </View>
                <MaterialCommunityIcons name="drag-horizontal-variant" size={24} color={mine ? colors.text : colors.textSecondary} />
              </View>
            </Animated.View>
          );
        })}
      </Animated.View>
      {onto !== null && (
        <Animated.View entering={reduce ? undefined : FadeIn.duration(120)} style={[styles.chipPlace, chip]}>
          <View style={[styles.chip, { backgroundColor: color }]}>
            <MaterialCommunityIcons name="link-variant" size={19} color={colors.onColor} />
            <Text style={styles.chipText} maxFontSizeMultiplier={1.1}>
              Solte para fazer juntos
            </Text>
          </View>
        </Animated.View>
      )}
    </Animated.View>
  );
}

const useStyles = themed(({ colors, shadow }) => ({
  flex: { flex: 1 },
  /** Por cima dos cartões, que continuam montados: é um deles que segura o gesto. */
  cover: { ...StyleSheet.absoluteFill, overflow: 'hidden', backgroundColor: colors.background },
  list: { width: '100%', maxWidth: 560, alignSelf: 'center' },
  row: { position: 'absolute', left: 12, right: 12, height: ROW, borderRadius: 22, borderWidth: 1.5, backgroundColor: colors.panel },
  /** Cresce para receber embaixo o que está na mão. */
  paired: { height: ROW + PITCH + 4, zIndex: 1 },
  inside: { height: ROW - 3, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8 },
  held: { zIndex: 2, boxShadow: `0 10px 26px ${shadow(0.55)}` },
  order: { width: 20, textAlign: 'center', fontFamily: fonts.title, fontSize: 17, color: colors.textSecondary },
  lit: { color: colors.text },
  name: { fontFamily: fonts.title, fontSize: 16.5, lineHeight: 20, letterSpacing: -0.2, color: colors.text },
  names: { fontSize: 15, lineHeight: 18 },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  chipPlace: { position: 'absolute', left: 0, right: 0, top: 0, height: CHIP, alignItems: 'center', zIndex: 3 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, borderRadius: 20, paddingHorizontal: 18, boxShadow: `0 6px 18px ${shadow(0.5)}` },
  chipText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onColor },
}));
