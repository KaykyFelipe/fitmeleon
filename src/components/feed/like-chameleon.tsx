import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';
import { useReduceMotion } from '@/lib/motion';
import { SPRING, themed, TIME, useTheme } from '@/theme';

const BODY =
  'M2.3 11.6 C3.4 9.2 5.4 7 9 4.4 C9.2 5.6 9.7 6.3 10.5 6.6 C14.6 5.6 18.6 7.4 19.3 11.2 C17.6 14.9 13.4 15.9 9.6 15 C7.4 14.5 4.4 14.3 2.8 13.2 C2.2 12.8 2 12.2 2.3 11.6 Z';
const TAIL = 'M19.2 10.8 C21.6 13.2 21.8 18.6 18.4 19.6 C15.8 20.3 14.7 17.4 16.6 16.8 C17.5 16.6 18.1 17.3 17.8 18';
const LEGS = 'M8.6 14.8 L8 18.4 M12.6 15.4 L12.2 18.4';
/** Da cabeça ao rabo, as cores das modalidades. */
const COLORS = ['home', 'run', 'gym', 'crossfit', 'meal'] as const;
const STOPS = [0, 0.3, 0.55, 0.78, 1];

/** A língua vai, pega a bolinha e volta. Só então a cor corre pelo corpo. */
const OUT = 110;
const CATCH = OUT * 2;
const TONGUE = 15;

type Tints = {
  /** Traço e fundo, quando ele não está sobre o fundo do app. */
  ink?: string;
  paper?: string;
};

function Drawing({ size, on, ink, paper }: { size: number; on: boolean } & Tints) {
  const { colors, modalities } = useTheme();
  const id = useSvgId('camaleao');
  const quiet = ink ?? colors.icon;
  const under = paper ?? colors.background;
  const paint = on ? `url(#${id})` : quiet;
  const line = { stroke: paint, strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <Svg width={size} height={size} viewBox="1 1.5 21.5 21.5">
      {on && (
        <Defs>
          <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={2} y1={8} x2={22} y2={17}>
            {COLORS.map((c, i) => (
              <Stop key={c} offset={STOPS[i]} stopColor={modalities[c].color} />
            ))}
          </LinearGradient>
        </Defs>
      )}
      <Path d={LEGS} fill="none" {...line} />
      <Path d={TAIL} fill="none" {...line} />
      <Path d={BODY} fill={on ? paint : under} {...line} />
      <Circle cx={7.4} cy={9.7} r={on ? 1.9 : 1.4} fill={on ? under : quiet} />
      {on && <Circle cx={7} cy={9.3} r={0.75} fill={ink ?? colors.text} />}
    </Svg>
  );
}

/** Uma bolinha de cor que salta do corpo e some. */
function Drop({ i, size, burst }: { i: number; size: number; burst: SharedValue<number> }) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const angle = -Math.PI * (0.1 + (i / (COLORS.length - 1)) * 0.8);
  const style = useAnimatedStyle(() => {
    const t = burst.get();
    return {
      opacity: t > 0 && t < 1 ? 1 - t * t : 0,
      transform: [{ translateX: Math.cos(angle) * size * 1.05 * t }, { translateY: Math.sin(angle) * size * 1.05 * t }, { scale: 1 - t * 0.6 }],
    };
  });
  return <Animated.View style={[styles.drop, { left: size / 2 - 2, top: size / 2 - 2, backgroundColor: modalities[COLORS[COLORS.length - 1 - i]].color }, style]} />;
}

type Props = {
  on: boolean;
  /** Muda a cada toque. Sem toque, como ao abrir o feed, a cor já vem pronta. */
  taps: number;
  size: number;
} & Tints;

/** O curtir do Fitmeleon: o camaleão estica a língua, pega a cor e ela corre da cabeça ao rabo. */
export function LikeChameleon({ on, taps, size, ink, paper }: Props) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const seen = useRef(taps);
  const fill = useSharedValue(on ? 1 : 0);
  const tongue = useSharedValue(0);
  const hop = useSharedValue(0);
  const burst = useSharedValue(0);

  useEffect(() => {
    const touched = taps !== seen.current;
    seen.current = taps;
    if (!touched || reduce) {
      fill.set(on ? 1 : 0);
      return;
    }
    if (!on) {
      tongue.set(0);
      burst.set(0);
      fill.set(withTiming(0, { duration: TIME.fade }));
      return;
    }
    tongue.set(withSequence(withTiming(1, { duration: OUT, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: OUT, easing: Easing.in(Easing.quad) })));
    fill.set(withDelay(CATCH, withTiming(1, { duration: TIME.swap, easing: Easing.out(Easing.quad) })));
    hop.set(withSequence(withTiming(-0.35, { duration: CATCH }), withTiming(1, { duration: TIME.fade, easing: Easing.out(Easing.quad) }), withSpring(0, { ...SPRING, damping: 8 })));
    burst.set(withSequence(withTiming(0, { duration: 0 }), withDelay(CATCH + 60, withTiming(1, { duration: TIME.swap * 1.5, easing: Easing.out(Easing.quad) }))));
  }, [burst, fill, hop, on, reduce, taps, tongue]);

  // Encolhe para pegar impulso, pula e volta com mola.
  const body = useAnimatedStyle(() => {
    const h = hop.get();
    return { transform: [{ translateY: -h * size * 0.3 }, { scaleX: 1 - h * 0.08 }, { scaleY: 1 + h * 0.22 }] };
  });
  const paint = useAnimatedStyle(() => ({ width: size * fill.get() }));
  const lick = useAnimatedStyle(() => ({ width: TONGUE * tongue.get(), opacity: tongue.get() > 0.02 ? 1 : 0 }));

  return (
    <View style={{ width: size, height: size }} aria-hidden>
      {COLORS.map((c, i) => (
        <Drop key={c} i={i} size={size} burst={burst} />
      ))}
      <Animated.View style={[styles.tongue, { right: size * 0.93, top: size * 0.46 }, lick]}>
        <View style={styles.tip} />
      </Animated.View>
      <Animated.View style={body}>
        <Drawing size={size} on={false} ink={ink} paper={paper} />
        <Animated.View style={[styles.paint, paint]}>
          <Drawing size={size} on ink={ink} paper={paper} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const useStyles = themed(({ modalities }) => ({
  paint: { position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' },
  drop: { position: 'absolute', width: 4, height: 4, borderRadius: 2 },
  tongue: { position: 'absolute', height: 2, borderRadius: 1, backgroundColor: '#ff7d92' },
  tip: { position: 'absolute', left: -2, top: -1.5, width: 5, height: 5, borderRadius: 2.5, backgroundColor: modalities.meal.color },
}));
