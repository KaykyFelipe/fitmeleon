import { useEffect } from 'react';
import Animated, {
  cancelAnimation, Easing, useAnimatedProps, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useReduceMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import type { Load } from '@/workouts/catalog';
import { figureFrame, moveBox, MOVES, SEGMENT, type Frame, type MoveId, type MoveShape, type Segment } from '@/workouts/figure';
import type { Muscle } from '@/workouts/muscles';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** `pin` é o miolo da anilha; sem ele, a cor da carga. */
export type Look = Record<'prop' | 'near' | 'far' | 'arm' | 'weight' | 'hole', string> & { pin?: string };
/** Cores do boneco no fundo do app e no papel branco das fichas. O papel é branco nos dois modos. */
const DARK: Look = { prop: '#3a3f44', near: '#868c94', far: '#565b61', arm: '#6a7078', weight: '#ffffff', hole: '#0b0c0d66' };
const PAPER: Look = { prop: '#d3d0de', near: '#7d838b', far: '#a2a7ad', arm: '#8e949b', weight: '#0b0c0d', hole: 'rgba(255, 255, 255, 0.5)' };

/** Grossura do trecho aceso: a mesma da parte do corpo que ele cobre. */
const LIT_WIDTH: Record<Segment, number> = { chest: 20, waist: 20, hip: 22, shoulder: 14, upper: 11, fore: 9, thigh: 13, shin: 12 };
const ON_ARM: Segment[] = ['shoulder', 'upper', 'fore'];

/** Relógio do movimento, de 0 a 1 e de volta. Uma lista usa um só para todos os bonecos. Com `active` falso, fora da tela, ele para. */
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
    clock.set(withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(clock);
  }, [active, clock, reduce]);
  return clock;
}

type LineKey = 'leg' | 'leg2' | 'torso' | 'upper' | 'fore' | 'lit' | 'cable';
type LineProps = { frame: SharedValue<Frame>; start: Frame; part: LineKey; color: string; width: number };

function Line({ frame, start, part, color, width }: LineProps) {
  const animatedProps = useAnimatedProps(() => ({ d: frame.get()[part] }));
  return (
    <AnimatedPath
      d={start[part]}
      animatedProps={animatedProps}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  );
}

type WeightProps = { frame: SharedValue<Frame>; start: Frame; at: 'load' | 'load2' };

/** Posições diretas, sem `transform`: no celular, o SVG nativo não anima a transformação de um grupo. */
function Disc({ frame, start, at, r, fill, ring }: WeightProps & { r: number; fill: string; ring?: string }) {
  const animatedProps = useAnimatedProps(() => ({ cx: frame.get()[at][0], cy: frame.get()[at][1] }));
  const [cx, cy] = start[at];
  return <AnimatedCircle cx={cx} cy={cy} r={r} fill={fill} stroke={ring} strokeWidth={ring ? 3 : 0} animatedProps={animatedProps} />;
}

function dumbbell([x, y]: readonly [number, number]): string {
  'worklet';
  const at = (dx: number, dy: number) => {
    'worklet';
    return `${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
  };
  return `M${at(-6, 0)}L${at(6, 0)}M${at(-8, -5)}L${at(-8, 5)}M${at(8, -5)}L${at(8, 5)}`;
}

function Dumbbell({ frame, start, at, color }: WeightProps & { color: string }) {
  const animatedProps = useAnimatedProps(() => ({ d: dumbbell(frame.get()[at]) }));
  return <AnimatedPath d={dumbbell(start[at])} stroke={color} strokeWidth={5} strokeLinecap="round" fill="none" animatedProps={animatedProps} />;
}

/** Alça e bola do kettlebell, penduradas na mão. */
function bellHandle([x, y]: readonly [number, number]): string {
  'worklet';
  return `M${(x - 7).toFixed(1)} ${(y + 8).toFixed(1)}C${(x - 13).toFixed(1)} ${(y - 8).toFixed(1)} ${(x + 13).toFixed(1)} ${(y - 8).toFixed(1)} ${(x + 7).toFixed(1)} ${(y + 8).toFixed(1)}`;
}

function Bell({ frame, start, at, color }: WeightProps & { color: string }) {
  const handle = useAnimatedProps(() => ({ d: bellHandle(frame.get()[at]) }));
  const ball = useAnimatedProps(() => ({ cx: frame.get()[at][0], cy: frame.get()[at][1] + 15 }));
  const [cx, cy] = start[at];
  return (
    <>
      <AnimatedPath d={bellHandle(start[at])} stroke={color} strokeWidth={4.5} fill="none" animatedProps={handle} />
      <AnimatedCircle cx={cx} cy={cy + 15} r={11} fill={color} animatedProps={ball} />
    </>
  );
}

function Weight({ load, look, ...where }: WeightProps & { load: Load; look: Look }) {
  if (load === 'dumbbell') return <Dumbbell {...where} color={look.weight} />;
  if (load === 'bell') return <Bell {...where} color={look.weight} />;
  if (load === 'ball') return <Disc {...where} r={9} fill={look.weight} />;
  return (
    <>
      <Disc {...where} r={14} fill={look.hole} ring={look.weight} />
      <Disc {...where} r={look.pin ? 5 : 3.5} fill={look.pin ?? look.weight} />
    </>
  );
}

type Props = {
  move: MoveId;
  load: Load;
  muscle: Muscle;
  color: string;
  width: number;
  height: number;
  clock: SharedValue<number>;
  /** Desenhado em papel branco. */
  paper?: boolean;
  /** Cores próprias, para o boneco em cima de um fundo colorido. */
  look?: Look;
};

/** Boneco fazendo o exercício, com o músculo principal aceso na cor da modalidade. */
export function MoveFigure({ move, load, muscle, color, width, height, clock, paper = false, look: own }: Props) {
  const { dark } = useTheme();
  const look = own ?? (paper || !dark ? PAPER : DARK);
  const shape: MoveShape = MOVES[move];
  const segment = SEGMENT[muscle];
  const frame = useDerivedValue(() => figureFrame(shape, clock.get(), segment));
  const start = figureFrame(shape, 0, segment);
  const head = useAnimatedProps(() => ({ cx: frame.get().head[0], cy: frame.get().head[1] }));
  const box = moveBox(move);
  const line = { frame, start };
  const lit = <Line {...line} part="lit" color={color} width={LIT_WIDTH[segment]} />;
  const litOnArm = ON_ARM.includes(segment);

  return (
    <Svg width={width} height={height} viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}>
      {shape.prop && <Path d={shape.prop} stroke={look.prop} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
      {shape.cable && <Line {...line} part="cable" color={look.arm} width={2} />}
      {shape.a.ft2 && <Line {...line} part="leg2" color={look.far} width={11} />}
      <Line {...line} part="leg" color={look.near} width={12} />
      <Line {...line} part="torso" color={look.near} width={20} />
      {!litOnArm && lit}
      <AnimatedCircle cx={start.head[0]} cy={start.head[1]} r={11} fill={look.near} animatedProps={head} />
      <Line {...line} part="upper" color={look.far} width={11} />
      <Line {...line} part="fore" color={look.arm} width={9} />
      {litOnArm && lit}
      {load !== 'none' && <Weight {...line} at="load" load={load} look={look} />}
      {load !== 'none' && shape.front && <Weight {...line} at="load2" load={load} look={look} />}
    </Svg>
  );
}
