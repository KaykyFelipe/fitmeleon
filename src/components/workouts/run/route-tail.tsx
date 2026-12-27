import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import type { Point } from '@/lib/geo';
import { useReduceMotion } from '@/lib/motion';
import { fonts, themed, useTheme } from '@/theme';
import { pathOf, routeShape, taper, type Mark, type XY } from '@/workouts/run-shape';

const MARK = 23;
const HALO = 50;
const PAD = 34;
/** O brilho do neon: camadas largas e fracas embaixo do traço. */
const GLOW = [[4.2, 0.07], [3, 0.12], [2, 0.2]] as const;

/** Quem corre, na ponta do percurso. O halo pulsa enquanto o GPS grava. */
function Runner({ x, y, color, moving }: XY & { color: string; moving: boolean }) {
  const styles = useStyles();
  const reduce = useReduceMotion();
  const beat = useSharedValue(0);
  useEffect(() => {
    if (reduce || !moving) beat.set(0);
    else beat.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [beat, moving, reduce]);
  const halo = useAnimatedStyle(() => ({ opacity: 0.32 - beat.get() * 0.14, transform: [{ scale: 0.86 + beat.get() * 0.24 }] }));
  return (
    <View style={[styles.runner, { left: x - HALO / 2, top: y - HALO / 2 }]}>
      <Animated.View style={[styles.halo, { backgroundColor: color }, halo]} />
      <View style={styles.dot}>
        <View style={[styles.pupil, { backgroundColor: color }]} />
      </View>
    </View>
  );
}

const KmMark = ({ km, x, y, color }: Mark & { color: string }) => {
  const styles = useStyles();
  return (
    <View style={[styles.mark, { left: x - MARK / 2, top: y - MARK / 2, borderColor: color }]}>
      <Text style={styles.markText} maxFontSizeMultiplier={1}>
        {km}
      </Text>
    </View>
  );
};

type Props = {
  segments: Point[][];
  color: string;
  /** Com quem corre na ponta. `paused` deixa o ponto quieto. */
  runner?: 'moving' | 'paused';
  thick?: number;
  /** Sem os quilômetros: no percurso de um post faltam as pontas, e os números sairiam do lugar. */
  marks?: boolean;
  label: string;
};

/** O percurso é a cauda do camaleão: enrolada na largada, cresce com a corrida. Ocupa todo o espaço que recebe. */
export function RouteTail({ segments, color, runner, thick = 8, marks = true, label }: Props) {
  const { lift } = useTheme();
  const styles = useStyles();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const shape = size.width > 0 && size.height > 0 ? routeShape(segments, { ...size, pad: PAD }) : null;
  const light = lift(color, 0.75);
  const lines = shape ? [pathOf([...shape.curl, ...shape.lines[0]]), ...shape.lines.slice(1).map(pathOf)] : [];
  const pieces = shape ? taper(shape, thick * 0.45, thick) : [];
  return (
    <View
      style={styles.fill}
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}>
      {shape && (
        <>
          <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {GLOW.map(([wide, opacity]) => lines.map((d, i) => <Path key={`${wide}.${i}`} d={d} stroke={color} strokeWidth={thick * wide} strokeOpacity={opacity} />))}
            {pieces.map((p, i) => (
              <Path key={i} d={p.d} stroke={color} strokeWidth={p.width} />
            ))}
            {pieces.map((p, i) => (
              <Path key={i} d={p.d} stroke={light} strokeWidth={p.width * 0.34} />
            ))}
          </Svg>
          {(marks ? shape.marks : []).map((m) => (
            <KmMark key={m.km} {...m} color={color} />
          ))}
          {runner && <Runner {...shape.end} color={color} moving={runner === 'moving'} />}
        </>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  fill: { flex: 1 },
  mark: { position: 'absolute', width: MARK, height: MARK, borderRadius: MARK / 2, borderWidth: 2, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  markText: { fontFamily: fonts.title, fontSize: 12, lineHeight: 16, color: colors.text },
  runner: { position: 'absolute', width: HALO, height: HALO, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: HALO, height: HALO, borderRadius: HALO / 2 },
  dot: { width: 25, height: 25, borderRadius: 13, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' },
  pupil: { width: 14, height: 14, borderRadius: 7 },
}));
