import { useEffect } from 'react';
import Animated, {
  Easing, useAnimatedProps, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useReduceMotion } from '@/lib/motion';
import { colors } from '@/theme';
import type { Load } from '@/workouts/catalog';
import { figureFrame, moveBox, MOVES, SEGMENT, type Frame, type MoveId, type MoveShape, type Segment } from '@/workouts/figure';
import type { Muscle } from '@/workouts/muscles';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const PROP = '#3a3f44';
const NEAR = '#868c94';
const FAR = '#565b61';
const ARM = '#6a7078';

/** Grossura do trecho aceso: a mesma da parte do corpo que ele cobre. */
const LIT_WIDTH: Record<Segment, number> = { chest: 20, waist: 20, hip: 22, shoulder: 14, upper: 11, fore: 9, thigh: 13, shin: 12 };
const ON_ARM: Segment[] = ['shoulder', 'upper', 'fore'];

/** Relógio do movimento, de 0 a 1 e de volta. Uma lista usa um só para todos os bonecos. */
export function useMoveClock(): SharedValue<number> {
  const reduce = useReduceMotion();
  const clock = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) clock.set(1);
    else clock.set(withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [clock, reduce]);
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
function Disc({ frame, start, at, r, fill, ring = false }: WeightProps & { r: number; fill: string; ring?: boolean }) {
  const animatedProps = useAnimatedProps(() => ({ cx: frame.get()[at][0], cy: frame.get()[at][1] }));
  const [cx, cy] = start[at];
  return <AnimatedCircle cx={cx} cy={cy} r={r} fill={fill} stroke={ring ? colors.text : undefined} strokeWidth={ring ? 3 : 0} animatedProps={animatedProps} />;
}

function dumbbell([x, y]: readonly [number, number]): string {
  'worklet';
  const at = (dx: number, dy: number) => {
    'worklet';
    return `${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
  };
  return `M${at(-6, 0)}L${at(6, 0)}M${at(-8, -5)}L${at(-8, 5)}M${at(8, -5)}L${at(8, 5)}`;
}

function Dumbbell({ frame, start, at }: WeightProps) {
  const animatedProps = useAnimatedProps(() => ({ d: dumbbell(frame.get()[at]) }));
  return <AnimatedPath d={dumbbell(start[at])} stroke={colors.text} strokeWidth={5} strokeLinecap="round" fill="none" animatedProps={animatedProps} />;
}

function Weight({ load, ...where }: WeightProps & { load: Load }) {
  if (load === 'dumbbell') return <Dumbbell {...where} />;
  if (load === 'ball') return <Disc {...where} r={9} fill={colors.text} />;
  return (
    <>
      <Disc {...where} r={14} fill={`${colors.background}66`} ring />
      <Disc {...where} r={3.5} fill={colors.text} />
    </>
  );
}

type Props = { move: MoveId; load: Load; muscle: Muscle; color: string; width: number; height: number; clock: SharedValue<number> };

/** Boneco fazendo o exercício, com o músculo principal aceso na cor da modalidade. */
export function MoveFigure({ move, load, muscle, color, width, height, clock }: Props) {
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
      {shape.prop && <Path d={shape.prop} stroke={PROP} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
      {shape.cable && <Line {...line} part="cable" color={ARM} width={2} />}
      {shape.a.ft2 && <Line {...line} part="leg2" color={FAR} width={11} />}
      <Line {...line} part="leg" color={NEAR} width={12} />
      <Line {...line} part="torso" color={NEAR} width={20} />
      {!litOnArm && lit}
      <AnimatedCircle cx={start.head[0]} cy={start.head[1]} r={11} fill={NEAR} animatedProps={head} />
      <Line {...line} part="upper" color={FAR} width={11} />
      <Line {...line} part="fore" color={ARM} width={9} />
      {litOnArm && lit}
      {load !== 'none' && <Weight {...line} at="load" load={load} />}
      {load !== 'none' && shape.front && <Weight {...line} at="load2" load={load} />}
    </Svg>
  );
}
