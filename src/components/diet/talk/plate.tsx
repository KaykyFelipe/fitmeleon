import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { TIME } from '@/theme';
import { FoodArt } from '../art';

/** De onde a comida sai, na tela: o centro e o tamanho. */
export type From = { x: number; y: number; size: number };
export type Bit = { id: string; art: string; from?: From };

/** Lugar de cada comida no arco de cima do prato, com o prato de 372 pontos: distância do centro e tamanho. */
const SPOTS: [x: number, y: number, size: number, turn: number][] = [[-112, -100, 84, -8], [-52, -138, 80, 5], [10, -146, 88, -4], [70, -130, 80, 7], [118, -92, 84, -6], [-62, -76, 74, 9], [62, -72, 78, -9], [0, -84, 80, 4]];
export const PLACES = SPOTS.length;
const RADIUS = 186;
/** Com o prato no meio, as comidas dão a volta no Leon. */
const RING = 104;
const FLY = { duration: 560, easing: Easing.bezier(0.3, 0, 0.2, 1) };

export type PlateAt = { x: number; y: number; radius: number };
type Props = { bits: (Bit | null)[]; /** Na conversa, metade para fora da tela. */ rest: PlateAt; /** Inteiro, na última pergunta e na montagem. */ center: PlateAt; stage: 'rest' | 'whole' | 'making' | 'served'; hidden: boolean };

/** O prato que vai se enchendo com o que a pessoa escolhe. */
export function Plate({ bits, rest, center, stage, hidden }: Props) {
  const reduce = useReduceMotion();
  const rise = useSharedValue(stage === 'rest' ? 0 : 1);
  const turn = useSharedValue(0);
  const shown = useSharedValue(reduce ? 1 : 0);
  const served = useSharedValue(0);
  const [whole, low] = [useSharedValue(center), useSharedValue(rest)];
  useEffect(() => {
    const to = { duration: reduce ? 0 : 620, easing: Easing.inOut(Easing.cubic) };
    // Ainda embaixo, ele já sobe para o lugar certo.
    whole.set(rise.get() === 0 ? center : withTiming(center, to));
    low.set(rest);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center.x, center.y, center.radius, rest.x, rest.y]);

  useEffect(() => {
    shown.set(hidden ? withTiming(0, { duration: TIME.fade }) : withDelay(120, withTiming(1, { duration: reduce ? 0 : 520, easing: Easing.out(Easing.cubic) })));
  }, [hidden, reduce, shown]);
  useEffect(() => {
    const up = stage === 'rest' ? 0 : 1;
    rise.set(reduce ? up : withTiming(up, { duration: 720, easing: Easing.inOut(Easing.cubic) }));
    served.set(stage === 'served' && !reduce ? withDelay(1500, withTiming(1, { duration: 620, easing: Easing.in(Easing.cubic) })) : 0);
    if (stage !== 'making' || reduce) {
      if (stage === 'rest' || stage === 'whole') {
        cancelAnimation(turn);
        turn.set(0);
      }
      return;
    }
    turn.set(0);
    turn.set(withDelay(300, withRepeat(withTiming(Math.PI * 2, { duration: 7000, easing: Easing.linear }), -1)));
  }, [reduce, rise, served, stage, turn]);

  const body = useAnimatedStyle(() => {
    const [k, center, rest] = [rise.get(), whole.get(), low.get()];
    const size = interpolate(k, [0, 1], [rest.radius, center.radius]) / RADIUS;
    return {
      opacity: Math.min(1, shown.get() * 1.5) * (1 - served.get()),
      transform: [{ translateX: interpolate(k, [0, 1], [rest.x, center.x]) }, { translateY: interpolate(k, [0, 1], [rest.y, center.y]) + (1 - shown.get()) * 220 * (1 - k) }, { scale: size * (1 + served.get() * 0.25) }],
    };
  });
  return (
    <Animated.View style={[styles.anchor, body]} aria-hidden>
      <View style={styles.plate}>
        <View style={styles.well} />
      </View>
      {bits.map((bit, i) => bit && <Food key={bit.id} bit={bit} place={i} rise={rise} turn={turn} rest={rest} />)}
    </Animated.View>
  );
}

function Food({ bit, place, rise, turn, rest }: { bit: Bit; place: number; rise: SharedValue<number>; turn: SharedValue<number>; rest: PlateAt }) {
  const reduce = useReduceMotion();
  const from = reduce ? undefined : bit.from;
  const fly = useSharedValue(from ? 0 : 1);
  const pop = useSharedValue(1);
  useEffect(() => {
    if (!from) return;
    fly.set(withTiming(1, FLY, (done) => {
      if (!done) return;
      pop.set(1.14);
      pop.set(withSpring(1, { damping: 9, stiffness: 240 }));
    }));
    // A comida voa uma vez, quando entra no prato.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [x, y, size, tilt] = SPOTS[place]!;
  const unit = rest.radius / RADIUS;
  const start = from ? { x: (from.x - rest.x) / unit, y: (from.y - rest.y) / unit, size: from.size / unit } : { x, y, size };
  const style = useAnimatedStyle(() => {
    const [k, e] = [rise.get(), fly.get()];
    const angle = (place * Math.PI * 2) / PLACES - Math.PI / 2 + turn.get();
    const at = (a: number, b: number) => a + (b - a) * k;
    const [restX, restY] = [start.x + (x - start.x) * e, start.y + (y - start.y) * e - Math.sin(Math.PI * e) * 46];
    const wide = at(start.size + (size - start.size) * e, 74) / size;
    return { transform: [{ translateX: at(restX, Math.cos(angle) * RING) - size / 2 }, { translateY: at(restY, Math.sin(angle) * RING) - size / 2 }, { scale: wide * pop.get() }, { rotate: `${tilt * e}deg` }] };
  });
  return (
    <Animated.View style={[styles.food, style]}>
      <FoodArt art={bit.art} size={size} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, pointerEvents: 'none' },
  plate: {
    position: 'absolute', left: -RADIUS, top: -RADIUS, width: RADIUS * 2, height: RADIUS * 2, borderRadius: RADIUS, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#f7f5f2', borderWidth: 2, borderColor: '#ddd8d1', boxShadow: '0 18px 50px rgba(0,0,0,0.35)',
  },
  well: { width: RADIUS * 1.28, height: RADIUS * 1.28, borderRadius: RADIUS, backgroundColor: '#fdfcfb', borderWidth: 3, borderColor: '#e6e2dc' },
  food: { position: 'absolute', left: 0, top: 0 },
});
