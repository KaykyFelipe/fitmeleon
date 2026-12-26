import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { Pressable } from '@/components/pressable';
import { useReduceMotion } from '@/lib/motion';
import type { Muscle } from '@/onboarding/flow';
import { themed, useTheme } from '@/theme';
import { useSvgId } from './use-svg-id';

/** Chama da sequência, com um leve tremular. */
export function Flame({ size = 84 }: { size?: number }) {
  const reduce = useReduceMotion();
  const outer = useSvgId('fora');
  const inner = useSvgId('dentro');
  const t = useSharedValue(0);
  // Em outra aba, ela não gasta bateria tremulando para ninguém.
  const focused = useIsFocused();
  useEffect(() => {
    if (reduce || !focused) return;
    t.set(0);
    t.set(withRepeat(withSequence(withTiming(1, { duration: 620, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 620, easing: Easing.inOut(Easing.sin) })), -1));
    return () => cancelAnimation(t);
  }, [focused, reduce, t]);
  const flicker = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + t.get() * 0.06 }, { rotate: `${(t.get() - 0.5) * 3}deg` }] }));
  return (
    <Animated.View style={flicker} aria-hidden>
      <Svg width={size} height={size * 1.2} viewBox="0 0 100 120">
        <Defs>
          <LinearGradient id={outer} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#ffd35c" />
            <Stop offset="0.5" stopColor="#ff9d2e" />
            <Stop offset="1" stopColor="#ff5140" />
          </LinearGradient>
          <LinearGradient id={inner} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff6d6" />
            <Stop offset="1" stopColor="#ffc247" />
          </LinearGradient>
        </Defs>
        <Path d="M54 4 C60 28 88 42 88 76 C88 101 71 116 50 116 C29 116 12 101 12 77 C12 58 23 48 29 34 C34 44 37 49 43 51 C50 38 47 20 54 4 Z" fill={`url(#${outer})`} />
        <Path d="M51 58 C55 71 69 77 69 92 C69 105 61 112 50 112 C39 112 31 105 31 93 C31 82 38 78 41 69 C45 73 48 72 51 58 Z" fill={`url(#${inner})`} />
      </Svg>
    </Animated.View>
  );
}

const METALS = {
  bronze: ['#f3c39a', '#b8713a', '#7a4320'],
  prata: ['#ffffff', '#b9c0c7', '#747c85'],
  platina: ['#f4fbff', '#a9c4d6', '#5f7d92'],
} as const;

/** Medalha de metal que entra girando no próprio eixo. */
export function Medal({ metal, ribbon, size = 72, delay = 0 }: { metal: keyof typeof METALS; ribbon: string; size?: number; delay?: number }) {
  const reduce = useReduceMotion();
  const id = useSvgId('metal');
  const turn = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    turn.set(withDelay(delay, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) })));
  }, [delay, reduce, turn]);
  const spin = useAnimatedStyle(() => ({
    opacity: Math.min(1, turn.get() * 4),
    transform: [{ perspective: 500 }, { rotateY: `${(1 - turn.get()) * 540}deg` }],
  }));
  const [light, mid, dark] = METALS[metal];
  return (
    <Animated.View style={spin} aria-hidden>
      <Svg width={size} height={size * 1.3} viewBox="0 0 80 104">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={light} />
            <Stop offset="0.5" stopColor={mid} />
            <Stop offset="1" stopColor={dark} />
          </LinearGradient>
        </Defs>
        <Path d="M22 0 H40 L50 40 H32 Z" fill={ribbon} />
        <Path d="M58 0 H40 L30 40 H48 Z" fill={ribbon} opacity={0.65} />
        <Circle cx={40} cy={67} r={35} fill={dark} />
        <Circle cx={40} cy={65} r={35} fill={`url(#${id})`} />
        <Circle cx={40} cy={65} r={27} fill={mid} stroke={light} strokeWidth={1.5} />
        <G transform="translate(18.5 46.5) scale(0.11) translate(-317 -285)">
          <Path d="M325 292 A176 176 0 0 1 501 467 V608 A176 174 0 0 1 325 435 Z" fill={light} />
          <Path d="M699 292 A176 176 0 0 0 523 467 V608 A176 174 0 0 0 699 435 Z" fill={light} />
        </G>
      </Svg>
    </Animated.View>
  );
}

type Side = 'frente' | 'costas';
const BOX = { x: 26, y: 8, width: 148, height: 374 };
const FIGURE_HEIGHT = 262;
const SCALE = FIGURE_HEIGHT / BOX.height;

/** Áreas de toque sobre o desenho: [x, y, largura, altura], nas medidas do desenho. */
const LIMBS: [Muscle, number, number, number, number][] = [
  ['ombros', 40, 66, 28, 32], ['ombros', 132, 66, 28, 32], ['bracos', 36, 98, 28, 54], ['bracos', 136, 98, 28, 54],
];
const TOUCH: Record<Side, [Muscle, number, number, number, number][]> = {
  frente: [...LIMBS, ['peito', 68, 70, 64, 42], ['abdomen', 68, 112, 64, 70], ['pernas', 66, 194, 68, 90]],
  costas: [...LIMBS, ['costas', 68, 62, 64, 106], ['gluteos', 66, 170, 68, 40], ['pernas', 66, 210, 68, 74], ['panturrilhas', 66, 284, 68, 56]],
};

type FigureProps = { side: Side; selected: Muscle[]; color: string; onToggle: (m: Muscle) => void };

/** Corpo geométrico, com cada grupo muscular tocável. */
export function MuscleFigure({ side, selected, color, onToggle }: FigureProps) {
  const { colors, dark } = useTheme();
  const base = colors.divider;
  const group = (muscle: Muscle, shapes: React.ReactNode) => {
    const on = selected.includes(muscle);
    return (
      <G fill={on ? color : dark ? '#3a3f45' : colors.glassStrong} stroke={on ? color : colors.background} strokeOpacity={on ? 0.35 : 1} strokeWidth={on ? 5 : 1.5}>
        {shapes}
      </G>
    );
  };
  return (
    <View style={{ width: BOX.width * SCALE, height: FIGURE_HEIGHT }} aria-hidden>
    <Svg width={BOX.width * SCALE} height={FIGURE_HEIGHT} viewBox={`${BOX.x} ${BOX.y} ${BOX.width} ${BOX.height}`}>
      <G fill={base}>
        <Circle cx={100} cy={32} r={19} />
        <Rect x={91} y={48} width={18} height={18} rx={5} />
        <Rect x={68} y={70} width={64} height={132} rx={20} />
        <Rect x={41} y={150} width={14} height={46} rx={7} />
        <Rect x={145} y={150} width={14} height={46} rx={7} />
        <Circle cx={48} cy={204} r={7} />
        <Circle cx={152} cy={204} r={7} />
        <Rect x={76} y={284} width={18} height={82} rx={9} />
        <Rect x={106} y={284} width={18} height={82} rx={9} />
        <Rect x={72} y={364} width={23} height={11} rx={5} />
        <Rect x={105} y={364} width={23} height={11} rx={5} />
      </G>
      {group('ombros', <><Ellipse cx={59} cy={84} rx={16} ry={15} /><Ellipse cx={141} cy={84} rx={16} ry={15} /></>)}
      {group('bracos', <><Rect x={42} y={100} width={18} height={48} rx={9} /><Rect x={140} y={100} width={18} height={48} rx={9} /></>)}
      {side === 'frente' ? (
        <>
          {group('peito', <><Path d="M98 74 H82 Q68 76 68 94 Q71 111 98 109 Z" /><Path d="M102 74 H118 Q132 76 132 94 Q129 111 102 109 Z" /></>)}
          {group('abdomen', [0, 1, 2].map((r) => (
            <G key={r}><Rect x={80} y={115 + r * 21} width={18} height={18} rx={5} /><Rect x={102} y={115 + r * 21} width={18} height={18} rx={5} /></G>
          )))}
          {group('pernas', <><Rect x={71} y={198} width={27} height={84} rx={13} /><Rect x={102} y={198} width={27} height={84} rx={13} /></>)}
        </>
      ) : (
        <>
          {group('costas', <><Path d="M100 64 L128 76 L100 106 L72 76 Z" /><Path d="M69 86 L98 113 V166 L78 152 Q68 122 69 86 Z" /><Path d="M131 86 L102 113 V166 L122 152 Q132 122 131 86 Z" /></>)}
          {group('gluteos', <><Rect x={70} y={174} width={29} height={34} rx={14} /><Rect x={101} y={174} width={29} height={34} rx={14} /></>)}
          {group('pernas', <><Rect x={71} y={212} width={27} height={70} rx={13} /><Rect x={102} y={212} width={27} height={70} rx={13} /></>)}
          {group('panturrilhas', <><Rect x={74} y={288} width={22} height={48} rx={11} /><Rect x={104} y={288} width={22} height={48} rx={11} /></>)}
        </>
      )}
    </Svg>
      {/* Para leitor de tela e teclado, a escolha é feita pelos botões abaixo do desenho. */}
      {TOUCH[side].map(([muscle, x, y, width, height], i) => (
        <Pressable
          key={i}
          focusable={false}
          tabIndex={-1}
          onPress={() => onToggle(muscle)}
          style={{ position: 'absolute', left: (x - BOX.x) * SCALE, top: (y - BOX.y) * SCALE, width: width * SCALE, height: height * SCALE }}
        />
      ))}
    </View>
  );
}

/** Foto de pessoa fictícia: inicial com aro na cor da modalidade. */
export function Initial({ letter, color, size = 44 }: { letter: string; color: string; size?: number }) {
  const styles = useStyles();
  return (
    <View style={[styles.ring, { width: size, height: size, borderRadius: size / 2, borderColor: color }]}>
      <Animated.Text style={[styles.initial, { fontSize: size * 0.4 }]}>{letter}</Animated.Text>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  ring: { borderWidth: 2.5, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  initial: { fontFamily: 'SpaceGrotesk_700Bold', color: colors.text },
}));
