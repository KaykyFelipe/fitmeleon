import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { Gas, NeonCanvas, useFlow, useLight } from '@/components/neon';
import { Pressable } from '@/components/pressable';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { smoothPath } from '@/lib/smooth-path';
import { fonts, themed, TIME, useTheme } from '@/theme';
import { shortDate } from '@/workouts/describe';

const HEIGHT = 176;
/** Com as datas embaixo: serve para guardar o lugar do gráfico antes de ele aparecer. */
export const PROGRESS_HEIGHT = HEIGHT + 18;
const TOP = 16;
const BOTTOM = 14;
const LEFT = 14;
const AXIS = 54;

/** A linha acende e corre do primeiro ao último ponto. */
function NeonLine({ path, width, color }: { path: string; width: number; color: string }) {
  const light = useLight(true);
  const filled = useFlow(1);
  return (
    <NeonCanvas box={[0, 0, width, HEIGHT]} width={width} style={StyleSheet.absoluteFill}>
      {(unit) => <Gas path={path} color={color} stroke={3 * unit} light={light} filled={filled} halo={0.8} />}
    </NeonCanvas>
  );
}

export type ChartPoint = {
  id: string;
  at: Date;
  value: number;
  record?: boolean;
  /** Lugar na largura, de 0 a 1. Sem ele, os pontos ficam a distâncias iguais. */
  pos?: number;
};

type Props = {
  points: ChartPoint[];
  color: string;
  /** Linhas do eixo, de baixo para cima. */
  lines: number[];
  now: Date;
  /** Texto das duas pontas; sem ele, é o dia. */
  edgeName?: (at: Date) => string;
  selected: number;
  onSelect: (index: number) => void;
  /** O que o leitor de tela diz de cada ponto. */
  describe: (point: ChartPoint, index: number) => string;
};

/** Um ponto por treino ou por registro de peso. Tocar, ou passar o mouse, mostra os números daquele dia. Use `key` com a medida para a linha se desenhar de novo. */
export function ProgressChart({ points, color, lines, now, edgeName = (at) => shortDate(at, now), selected, onSelect, describe }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const [low, high] = [lines[0], lines[lines.length - 1]];
  const plot = width - LEFT - AXIS;
  const y = (v: number) => HEIGHT - BOTTOM - ((v - low) / (high - low)) * (HEIGHT - BOTTOM - TOP);
  const at = points.map((p, i) => ({ x: LEFT + plot * (p.pos ?? (points.length > 1 ? i / (points.length - 1) : 0.5)), y: y(p.value) }));
  // Cada ponto é dono da faixa até a metade do caminho para o vizinho: dá para acertar sem mirar no ponto.
  const edge = (i: number) => (i <= 0 ? 0 : i >= at.length ? LEFT + plot + 12 : (at[i - 1].x + at[i].x) / 2);
  const mark = at[selected];

  const pick = (i: number) => {
    if (i === selected) return;
    haptic.tap();
    onSelect(i);
  };

  return (
    <View>
      <View style={styles.plot} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <>
            <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill}>
              {lines.map((v) => (
                <Line key={v} x1={0} x2={LEFT + plot + 8} y1={y(v)} y2={y(v)} stroke={colors.divider} strokeWidth={1} />
              ))}
              <Line x1={mark.x} x2={mark.x} y1={4} y2={HEIGHT - BOTTOM} stroke={colors.textSecondary} strokeWidth={1.2} strokeDasharray="2 4" />
            </Svg>
            {lines.map((v) => (
              <Text key={v} style={[styles.axis, { top: y(v) - 8 }]} aria-hidden>
                {formatNumber(v)}
              </Text>
            ))}
            {at.length > 1 && <NeonLine path={smoothPath(at)} width={width} color={color} />}
            {at.map((p, i) => {
              const size = i === selected ? 16 : points[i].record ? 12 : 9;
              return (
                <Animated.View
                  key={points[i].id}
                  entering={reduce ? undefined : FadeIn.duration(TIME.fade).delay((i / at.length) * TIME.trace)}
                  pointerEvents="none"
                  style={[
                    styles.dot,
                    { left: p.x - size / 2, top: p.y - size / 2, width: size, height: size, borderRadius: size / 2, borderColor: color },
                    { backgroundColor: points[i].record ? colors.text : i === selected ? color : colors.card },
                  ]}
                />
              );
            })}
            {at.map((_, i) => (
              <Pressable
                key={points[i].id}
                style={[styles.hit, { left: edge(i), width: edge(i + 1) - edge(i) }]}
                onPress={() => pick(i)}
                onHoverIn={() => onSelect(i)}
                accessibilityRole="button"
                accessibilityLabel={describe(points[i], i)}
                aria-selected={i === selected}
              />
            ))}
          </>
        )}
      </View>
      {points.length > 1 && (
        <View style={styles.dates}>
          <Text style={styles.date}>{edgeName(points[0].at)}</Text>
          <Text style={styles.date}>{edgeName(points[points.length - 1].at)}</Text>
        </View>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  plot: { height: HEIGHT },
  axis: { position: 'absolute', right: 0, fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  dot: { position: 'absolute', borderWidth: 2 },
  hit: { position: 'absolute', top: 0, bottom: 0 },
  dates: { flexDirection: 'row', justifyContent: 'space-between', paddingRight: AXIS - 16, marginTop: 2 },
  date: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.textSecondary },
}));
