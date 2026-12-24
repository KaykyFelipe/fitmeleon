import { useEffect } from 'react';
import Animated, {
  Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { useReduceMotion } from '@/lib/motion';
import { useTheme } from '@/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

type Props = {
  size?: number;
  color?: string;
  /** Para onde o olho aponta, de -1 a 1. */
  look?: { x: number; y: number };
  background?: string;
};

/**
 * As folhas do ícone do app, com vida: o olho acompanha a pessoa, pisca, e o corpo muda de cor.
 * As medidas são as de assets/images/icon.png.
 */
export function Chameleon({ size = 96, color: given, look = { x: 0.4, y: -0.4 }, background: behind }: Props) {
  const { colors } = useTheme();
  const color = given ?? colors.action;
  const background = behind ?? colors.background;
  const reduce = useReduceMotion();
  const open = useSharedValue(1);
  const pop = useSharedValue(1);
  const px = useSharedValue(look.x);
  const py = useSharedValue(look.y);

  // Pisca de tempos em tempos.
  useEffect(() => {
    if (reduce) return;
    open.set(
      withRepeat(withSequence(withDelay(2600, withTiming(0.05, { duration: 90 })), withTiming(1, { duration: 130 })), -1),
    );
  }, [open, reduce]);

  // Ao trocar de cor, dá um pulinho.
  useEffect(() => {
    if (reduce) return;
    pop.set(withSequence(withTiming(0.88, { duration: 110 }), withSpring(1, { damping: 7, stiffness: 190 })));
  }, [color, pop, reduce]);

  useEffect(() => {
    const config = { duration: reduce ? 0 : 420, easing: Easing.out(Easing.cubic) };
    px.set(withTiming(look.x, config));
    py.set(withTiming(look.y, config));
  }, [look.x, look.y, px, py, reduce]);

  const body = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  const eye = useAnimatedProps(() => ({ ry: 51 * open.get() }));
  const pupil = useAnimatedProps(() => ({ cx: 620 + px.get() * 22, cy: 415 + py.get() * 22, r: 24 * Math.min(1, open.get() * 1.3) }));

  return (
    <Animated.View style={body} aria-hidden>
      <Svg width={size} height={size * (330 / 390)} viewBox="317 285 390 330">
        <Path d="M325 292 A176 176 0 0 1 501 467 V608 A176 174 0 0 1 325 435 Z" fill={color} />
        <Path d="M699 292 A176 176 0 0 0 523 467 V608 A176 174 0 0 0 699 435 Z" fill={color} />
        <Path
          d="M404 434 C398 430 401 420 410 421 C424 424 421 445 402 446 C382 446 376 420 390 408 C410 390 450 398 455 434 C460 480 462 520 506 590"
          stroke={background}
          strokeWidth={18}
          strokeLinecap="round"
          fill="none"
        />
        <Path d="M518 550 C580 554 628 530 663 490" stroke={background} strokeWidth={18} strokeLinecap="round" fill="none" />
        <AnimatedEllipse cx={620} cy={415} rx={51} ry={51} fill={background} animatedProps={eye} />
        <AnimatedCircle cx={629} cy={406} r={24} fill={color} animatedProps={pupil} />
      </Svg>
    </Animated.View>
  );
}
