import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withRepeat, withSequence, withTiming, type SharedValue,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { MOVE_ART, STEPS, type MoveArt, type Pair } from '@/workouts/move-art';
import { AT_REST, CYCLE, moveAt, moveFrames, paceAt } from '@/workouts/move-time';
import { toSportId, type SportId } from '@/workouts/more-sports';
import { SPORT_ART } from '@/workouts/sport-art';
import { MoveSprite } from './move-sprite';

/** Os quadros ficam em folhas, quatro por linha. */
const COLUMNS = 4;
/** A partir deste tamanho a figura usa todas as folhas: em um papel ou cartão, com vários na tela, os quadros da primeira bastam. */
const FULL = 200;
/** O relógio com "menos movimento" ligado: a figura fica no fim do exercício, a posição que mais explica. */
const STILL = -1;

/** `value` vai de 0 a 1 sem parar. No Android ele fica parado: lá o manequim conta o próprio tempo, e só precisa saber se está ativo. */
export type MoveClock = { value: SharedValue<number>; active: boolean };

/** Relógio do movimento. Uma tela usa um só para todos os manequins. Com `active` falso, fora da tela, ele para, e depois segue de onde estava. */
export function useMoveClock(active = true): MoveClock {
  const reduce = useReduceMotion();
  const clock = useSharedValue(reduce ? STILL : 0);
  useEffect(() => {
    if (reduce) {
      clock.set(STILL);
      return;
    }
    if (!active || MoveSprite) return;
    const from = Math.max(0, clock.get());
    clock.set(
      withSequence(
        withTiming(1, { duration: (1 - from) * CYCLE, easing: Easing.linear }),
        withTiming(0, { duration: 0 }),
        withRepeat(withTiming(1, { duration: CYCLE, easing: Easing.linear }), -1),
      ),
    );
    return () => cancelAnimation(clock);
  }, [active, clock, reduce]);
  return { value: clock, active };
}

type LayersProps = { art: Pair; color: string; width: number; height: number; onReady?: () => void; later?: boolean };

/** A cor do músculo por baixo e o corpo por cima: no lugar do músculo aceso, a imagem do corpo só tem a luz e a sombra dele. `later`: pode chegar depois das outras. */
function Layers({ art: [body, lit], color, width, height, onReady, later }: LayersProps) {
  // Só avisa com as duas prontas: sozinho, o corpo apareceria com o músculo vazado.
  const got = useRef({ body: false, lit: false });
  const came = (part: 'body' | 'lit') => {
    got.current[part] = true;
    if (got.current.body && got.current.lit) onReady?.();
  };
  return (
    <>
      <Image source={lit} style={[styles.layer, { width, height }]} contentFit="fill" tintColor={color} allowDownscaling={false} priority={later ? 'low' : 'normal'} onLoad={() => came('lit')} />
      <Image source={body} style={[styles.layer, { width, height }]} contentFit="fill" allowDownscaling={false} priority={later ? 'low' : 'normal'} onLoad={() => came('body')} />
    </>
  );
}

type SheetProps = {
  art: Pair;
  color: string;
  size: number;
  /** Qual das folhas em uso é esta, e quantas são. Os quadros se alternam entre elas. */
  turn: number;
  count: number;
  /** Quantas folhas a figura tem, mesmo as que não estão em uso. */
  sheets: number;
  /** Quadros em cada folha. */
  each: number;
  /** A figura anda em círculo: o último quadro emenda no primeiro. */
  loop: boolean;
  /** O quadro de cada passo da volta, nos gestos de esporte. */
  pace?: string;
  /** De 0 a 1; negativo enquanto não começou. */
  progress: SharedValue<number>;
  onReady: () => void;
};

/** Uma folha de quadros, recortada no quadro do instante. */
function Sheet({ art, color, size, turn, count, each, loop, pace, sheets, progress, onReady }: SheetProps) {
  const rows = Math.ceil(each / COLUMNS);
  const frame = useAnimatedStyle(() => {
    const p = progress.get();
    const now = p < 0 ? 0 : pace ? Math.floor((paceAt(p, pace) * count) / sheets) : loop ? Math.floor(p * each * count) % (each * count) : Math.round(p * STEPS * count);
    const at = Math.floor(now / count);
    return { opacity: p >= 0 && now % count === turn ? 1 : 0, transform: [{ translateX: -(at % COLUMNS) * size }, { translateY: -Math.floor(at / COLUMNS) * size }] };
  });
  return (
    <Animated.View style={[styles.layer, { width: size * COLUMNS, height: size * rows }, frame]}>
      <Layers art={art} color={color} width={size * COLUMNS} height={size * rows} onReady={onReady} later={turn > 0} />
    </Animated.View>
  );
}

type MovingProps = { art: MoveArt; color: string; size: number; clock: SharedValue<number>; full: boolean; still: boolean };

function Moving({ art, color, size, clock, full, still }: MovingProps) {
  // As outras folhas têm os quadros do meio. O movimento começa com a primeira e fica mais liso quando elas chegam.
  const sheets = full && !still ? art.sheets : art.sheets.slice(0, 1);
  const [ready, setReady] = useState<number[]>([]);
  const count = ready.length === sheets.length ? sheets.length : 1;
  const { loop, turns, down, pace } = art;
  const long = art.sheets.length > 2;
  const each = loop ? loop / art.sheets.length : STEPS + 1;
  /** O instante do relógio em que a primeira folha ficou pronta: o movimento parte dali, da mesma pose que já estava na tela. */
  const start = useSharedValue(-1);
  const time = useDerivedValue(() => (start.get() < 0 ? -1 : clock.get() < 0 ? 0 : (clock.get() - start.get() + 1) % 1));
  const progress = useDerivedValue(() => (time.get() < 0 ? -1 : clock.get() < 0 ? 1 : moveAt(time.get(), { turns, long, down })));
  // A primeira pose, nítida, espera a folha. Ela ainda fica um instante por baixo, para não piscar na troca.
  const first = useAnimatedStyle(() => ({ opacity: time.get() < 0 || (clock.get() >= 0 && time.get() < AT_REST) ? 1 : 0 }));
  const came = (turn: number) => {
    if (turn === 0) start.set(Math.max(0, clock.get()));
    setReady((was) => (was.includes(turn) ? was : [...was, turn]));
  };
  return (
    <>
      {/* Parado, o que se vê é a última pose: mostrar a primeira antes seria um salto. */}
      {!still && (
        <Animated.View style={[styles.layer, first]}>
          <Layers art={art.first} color={color} width={size} height={size} />
        </Animated.View>
      )}
      {sheets.map((sheet, i) => (
        <Sheet key={i} art={sheet} color={color} size={size} turn={i} count={count} each={each} loop={loop !== undefined} pace={pace} sheets={art.sheets.length} progress={progress} onReady={() => came(i)} />
      ))}
    </>
  );
}

/** Os gestos dos outros esportes: "esporte:futebol". */
const SPORT = 'esporte:';
export const sportFigure = (id: SportId) => `${SPORT}${id}`;
function sport(id: string): MoveArt | undefined {
  const found = id.startsWith(SPORT) ? toSportId(id.slice(SPORT.length)) : null;
  return found ? SPORT_ART[found]() : undefined;
}

const arts = new Map<string, MoveArt | undefined>();
function artOf(id: string): MoveArt | undefined {
  if (!arts.has(id)) arts.set(id, sport(id) ?? MOVE_ART[id]?.());
  return arts.get(id);
}

const timelines = new Map<string, string>();
/** A linha do tempo é a mesma para todos os exercícios do mesmo tipo. */
function timeline({ sheets, loop, turns, down, pace }: MoveArt): string {
  if (pace) return pace;
  const kind = { turns, down, long: sheets.length > 2 };
  const frames = loop ?? STEPS * sheets.length + 1;
  const key = `${frames} ${JSON.stringify(kind)}`;
  const ready = timelines.get(key) ?? moveFrames(frames, kind);
  timelines.set(key, ready);
  return ready;
}

type Props = {
  /** O exercício, pelo `id` do catálogo. */
  id: string;
  /** Cor do músculo aceso. */
  color: string;
  /** Lado do quadro, que é quadrado. */
  size: number;
  /** Sem ele, o manequim fica parado: é o das listas. */
  clock?: MoveClock;
  /** Usa todos os quadros. Já vale para as grandes; em uma pequena, peça só quando ela estiver sozinha na tela. */
  full?: boolean;
};

/**
 * O manequim fazendo o exercício no aparelho certo, com os músculos que trabalham acesos na cor da modalidade.
 * No Android, um componente nativo desenha tudo (modules/fitmeleon-android): as folhas inteiras e o relógio do JavaScript pesavam demais nele.
 */
export function MoveFigure({ id, color, size: wanted, clock, full }: Props) {
  const reduce = useReduceMotion();
  const art = artOf(id);
  const size = Math.round(wanted);
  if (!art) return null;
  const large = size >= FULL;
  if (MoveSprite) {
    const moves = Boolean(clock) && (large || !reduce);
    return (
      <MoveSprite
        poster={moves ? (reduce ? null : art.first) : art.still} sheets={!moves ? [] : reduce ? art.sheets.slice(0, 1) : art.sheets}
        color={color} frames={moves && !reduce ? timeline(art) : ''} rest={moves ? STEPS : 0} playing={clock?.active ?? false} style={{ ...styles.box, width: size, height: size }}
      />
    );
  }
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      {/* Parada e pequena, a imagem das listas já é nítida. */}
      {clock && (large || !reduce) ? (
        <Moving key={id} art={art} color={color} size={size} clock={clock.value} full={full ?? large} still={reduce} />
      ) : (
        <Layers art={art.still} color={color} width={size} height={size} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', pointerEvents: 'none' },
  layer: { position: 'absolute', left: 0, top: 0 },
});
