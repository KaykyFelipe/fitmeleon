import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { useSvgId } from '@/components/onboarding/use-svg-id';
import { formatNumber } from '@/lib/format';
import { useReduceMotion } from '@/lib/motion';
import { smoothPath } from '@/lib/smooth-path';
import type { ChartData } from '@/profile/stats';
import { fonts, themed, useTheme } from '@/theme';

const HEIGHT = 132;
const TOP = 14;
const BOTTOM = 8;
const LEFT = 8;
/** O espaço dos números do eixo. Cresce para "10.000 kg" caber. */
const axisFor = (text: string) => Math.max(58, Math.ceil(text.length * 6.2) + 14);

type Props = { data: ChartData; color: string; label: string; duration: number };

/** Gráfico das 12 semanas: a linha se desenha da esquerda para a direita e a semana atual ganha destaque. */
export function WeekChart({ data, color, label, duration }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const gradient = useSvgId('area');
  const [width, setWidth] = useState(0);
  const drawn = useSharedValue(reduce ? 1 : 0);
  const measured = width > 0;

  useEffect(() => {
    if (measured && !reduce) drawn.set(withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }));
  }, [drawn, duration, measured, reduce]);

  const reveal = useAnimatedStyle(() => ({ width: drawn.get() * width }));
  const highlight = useAnimatedStyle(() => {
    const p = Math.max(0, (drawn.get() - 0.85) / 0.15);
    return { opacity: p, transform: [{ scale: 0.4 + p * 0.6 }] };
  });

  const axis = axisFor(`${formatNumber(data.top)} ${data.unit}`);
  const plot = width - LEFT - axis;
  const base = HEIGHT - BOTTOM;
  const y = (v: number) => base - (v / data.top) * (base - TOP);
  const points = data.values.map((v, i) => ({ x: LEFT + (i * plot) / (data.values.length - 1), y: y(v) }));
  const last = points[points.length - 1];
  const line = measured ? smoothPath(points) : '';
  const levels = [data.top, data.top / 2, 0];

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ height: HEIGHT }}>
        {measured && (
          <>
            <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill}>
              {levels.map((v) => (
                <Line key={v} x1={LEFT} x2={LEFT + plot} y1={y(v)} y2={y(v)} stroke={colors.divider} strokeWidth={1} />
              ))}
            </Svg>
            {levels.map((v) => (
              <Text key={v} style={[styles.axis, { top: y(v) - 8, width: axis - 12 }]} numberOfLines={1}>
                {formatNumber(v)} {data.unit}
              </Text>
            ))}
            <Animated.View style={[styles.reveal, reveal]}>
              <Svg width={width} height={HEIGHT}>
                <Defs>
                  <LinearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={color} stopOpacity={0.42} />
                    <Stop offset="1" stopColor={color} stopOpacity={0} />
                  </LinearGradient>
                </Defs>
                <Path d={`${line} L${last.x} ${base} L${points[0].x} ${base} Z`} fill={`url(#${gradient})`} />
                <Path d={line} stroke={color} strokeWidth={2} fill="none" strokeLinejoin="round" />
                {points.slice(0, -1).map((p) => (
                  <Circle key={p.x} cx={p.x} cy={p.y} r={3.5} fill={colors.card} stroke={color} strokeWidth={1.8} />
                ))}
                <Line x1={last.x} x2={last.x} y1={2} y2={base} stroke={colors.textSecondary} strokeWidth={1.2} strokeDasharray="2 4" />
              </Svg>
            </Animated.View>
            <Animated.View style={[styles.halo, { left: last.x - 11, top: last.y - 11, backgroundColor: `${color}40` }, highlight]}>
              <View style={[styles.dot, { backgroundColor: color }]} />
            </Animated.View>
          </>
        )}
      </View>
      <View style={styles.months}>
        {measured &&
          data.months.map((m) => (
            <Text key={m.label} style={[styles.month, { left: points[m.index].x - LEFT }]}>
              {m.label}
            </Text>
          ))}
      </View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  reveal: { position: 'absolute', left: 0, top: 0, height: HEIGHT, overflow: 'hidden' },
  axis: { position: 'absolute', right: 0, fontFamily: fonts.body, fontSize: 11, lineHeight: 16, color: colors.textSecondary },
  halo: { position: 'absolute', width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 11, height: 11, borderRadius: 6 },
  months: { height: 20 },
  month: { position: 'absolute', top: 2, fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.textSecondary },
}));
