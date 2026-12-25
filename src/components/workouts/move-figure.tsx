import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { FRAMES, MOVE_ART, type MoveArt } from '@/workouts/move-art';

/** Os quadros ficam em uma folha só, quatro por linha. */
const COLUMNS = 4;
/** Ida e volta de uma repetição. */
const REP = 2600;
/** Nos movimentos que andam em círculo, como a corrida, quantas voltas cabem em uma repetição. */
const TURNS = 3;

/** Sem movimento, o fim do exercício: a posição que mais explica. */
const STILL = 0.5;

/** O quadro de cada instante: na repetição, vai e volta com calma nas pontas; no movimento em círculo, segue sempre em frente. */
function frameAt(time: number, frames: number, loop: boolean): number {
  'worklet';
  if (loop) return Math.floor(((time * TURNS) % 1) * frames) % frames;
  const there = time < 0.5 ? time * 2 : 2 - time * 2;
  const eased = there < 0.5 ? 2 * there * there : 1 - 2 * (1 - there) * (1 - there);
  return Math.round(eased * (frames - 1));
}

/** Relógio do movimento, de 0 a 1 sem parar. Uma lista usa um só para todos os manequins. Com `active` falso, fora da tela, ele para. */
export function useMoveClock(active = true): SharedValue<number> {
  const reduce = useReduceMotion();
  const clock = useSharedValue(reduce ? STILL : 0);
  useEffect(() => {
    if (reduce) {
      clock.set(STILL);
      return;
    }
    if (!active) return;
    clock.set(0);
    clock.set(withRepeat(withTiming(1, { duration: REP, easing: Easing.linear }), -1));
    return () => cancelAnimation(clock);
  }, [active, clock, reduce]);
  return clock;
}

type LayersProps = { body: number; lit: number; color: string; width: number; height: number; onLoad?: (part: 'body' | 'lit') => void; later?: boolean };

/** A cor do músculo por baixo e o corpo por cima: no lugar do músculo aceso, a imagem do corpo só tem a luz e a sombra dele. `later`: espera as imagens menores da tela. */
const Layers = ({ body, lit, color, width, height, onLoad, later }: LayersProps) => (
  <>
    <Image source={lit} style={[styles.layer, { width, height }]} contentFit="fill" tintColor={color} allowDownscaling={false} priority={later ? 'low' : 'normal'} onLoad={() => onLoad?.('lit')} />
    <Image source={body} style={[styles.layer, { width, height }]} contentFit="fill" allowDownscaling={false} priority={later ? 'low' : 'normal'} onLoad={() => onLoad?.('body')} />
  </>
);

function Moving({ art, color, size, clock }: { art: MoveArt; color: string; size: number; clock: SharedValue<number> }) {
  // Só com as duas folhas prontas: sozinho, o corpo apareceria com o músculo vazado.
  const [loaded, setLoaded] = useState({ body: false, lit: false });
  const ready = loaded.body && loaded.lit;
  const loop = art.loop !== undefined;
  const frames = art.loop ?? FRAMES;
  const rows = Math.ceil(frames / COLUMNS);
  const frame = useAnimatedStyle(() => {
    const at = frameAt(clock.get(), frames, loop);
    return { transform: [{ translateX: -(at % COLUMNS) * size }, { translateY: -Math.floor(at / COLUMNS) * size }] };
  });
  return (
    <>
      {!ready && <Layers body={art.still} lit={art.stillLit} color={color} width={size} height={size} />}
      <Animated.View style={[{ width: size * COLUMNS, height: size * rows, opacity: ready ? 1 : 0 }, frame]}>
        <Layers body={art.sheet} lit={art.lit} color={color} width={size * COLUMNS} height={size * rows} onLoad={(part) => setLoaded((was) => ({ ...was, [part]: true }))} later />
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
