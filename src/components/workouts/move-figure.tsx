import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { FRAMES, MOVE_ART, type MoveArt } from '@/workouts/move-art';

/** Os quadros ficam em uma folha só, quatro por linha. */
const COLUMNS = 4;
const ROWS = Math.ceil(FRAMES / COLUMNS);

/** Relógio do movimento, de 0 a 1 e de volta. Uma lista usa um só para todos os manequins. Com `active` falso, fora da tela, ele para. */
export function useMoveClock(active = true): SharedValue<number> {
  const reduce = useReduceMotion();
  const clock = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      clock.set(1);
      return;
    }
    if (!active) return;
    clock.set(0);
    clock.set(withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(clock);
  }, [active, clock, reduce]);
  return clock;
}

type LayersProps = { body: number; lit: number; color: string; width: number; height: number; onLoad?: () => void };

/** A cor do músculo por baixo e o corpo por cima: no lugar do músculo aceso, a imagem do corpo só tem a luz e a sombra dele. */
const Layers = ({ body, lit, color, width, height, onLoad }: LayersProps) => (
  <>
    <Image source={lit} style={[styles.layer, { width, height }]} contentFit="fill" tintColor={color} allowDownscaling={false} />
    <Image source={body} style={[styles.layer, { width, height }]} contentFit="fill" allowDownscaling={false} onLoad={onLoad} />
  </>
);

function Moving({ art, color, size, clock }: { art: MoveArt; color: string; size: number; clock: SharedValue<number> }) {
  const [ready, setReady] = useState(false);
  const frame = useAnimatedStyle(() => {
    const at = Math.round(Math.max(0, Math.min(1, clock.get())) * (FRAMES - 1));
    return { transform: [{ translateX: -(at % COLUMNS) * size }, { translateY: -Math.floor(at / COLUMNS) * size }] };
  });
  return (
    <>
      {!ready && <Layers body={art.still} lit={art.stillLit} color={color} width={size} height={size} />}
      <Animated.View style={[{ width: size * COLUMNS, height: size * ROWS, opacity: ready ? 1 : 0 }, frame]}>
        <Layers body={art.sheet} lit={art.lit} color={color} width={size * COLUMNS} height={size * ROWS} onLoad={() => setReady(true)} />
      </Animated.View>
    </>
  );
}

type Props = {
  /** O exercício, pelo `id` do catálogo. */
  id: string;
  /** Cor do músculo aceso. */
  color: string;
  /** Lado do quadro, que é quadrado. */
  size: number;
  /** Sem ele, o manequim fica parado: é o das listas. */
  clock?: SharedValue<number>;
};

/** O manequim fazendo o exercício no aparelho certo, com os músculos que trabalham acesos na cor da modalidade. */
export function MoveFigure({ id, color, size: wanted, clock }: Props) {
  const art = MOVE_ART[id];
  const size = Math.round(wanted);
  if (!art) return null;
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      {clock ? <Moving key={id} art={art} color={color} size={size} clock={clock} /> : <Layers body={art.still} lit={art.stillLit} color={color} width={size} height={size} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', pointerEvents: 'none' },
  layer: { position: 'absolute', left: 0, top: 0 },
});
