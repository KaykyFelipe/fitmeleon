import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import type { Bar, Bars } from '@/profile/panel';
import { colors, fonts, MODALITIES, TIME } from '@/theme';

const HEIGHT = 148;
const AXIS = 52;
const PART_GAP = 2;

function Column({ bar, top, index, play, dim }: { bar: Bar; top: number; index: number; play: boolean; dim: boolean }) {
  const reduce = useReduceMotion();
  const full = Math.max(4 * bar.parts.length + PART_GAP * (bar.parts.length - 1), (bar.value / top) * HEIGHT);
  const grown = useSharedValue(0);
  useEffect(() => {
    if (play && !reduce) grown.set(withDelay(index * 40, withTiming(1, { duration: TIME.trace, easing: Easing.out(Easing.cubic) })));
  }, [grown, index, play, reduce]);
  const style = useAnimatedStyle(() => ({ height: full * (reduce ? 1 : grown.get()) }));
  if (bar.value === 0) return <View style={styles.none} />;
  return (
    <Animated.View style={[styles.bar, dim && styles.dim, style]}>
      {/* A primeira modalidade fica embaixo, sempre na mesma ordem. */}
      {[...bar.parts].reverse().map(({ modality, value: share }) => (
        <View key={modality} style={[styles.part, { flexGrow: share, backgroundColor: MODALITIES[modality].color }]} />
      ))}
    </Animated.View>
  );
}

type Props = {
  data: Bars;
  /** Texto embaixo de cada barra; vazio quando não cabe. */
  labels: string[];
  play: boolean;
  selected: number | null;
  onSelect: (index: number | null) => void;
  /** O que o leitor de tela diz de cada barra. */
  describe: (bar: Bar) => string;
};

/** Barras empilhadas por modalidade. Tocar numa barra mostra os números dela; tocar de novo volta ao total. */
export function BarsChart({ data, labels, play, selected, onSelect, describe }: Props) {
  const levels = [data.top, data.top / 2, 0];
  return (
    <View>
      <View style={styles.plot}>
        {levels.map((v) => (
          <View key={v} style={[styles.level, { bottom: (v / data.top) * HEIGHT }]}>
            <View style={styles.line} />
            <Text style={styles.axis} aria-hidden>
              {v.toLocaleString('pt-BR')} {data.unit}
            </Text>
          </View>
        ))}
        <View style={styles.columns}>
          {data.bars.map((bar, i) => (
            <Pressable
              key={bar.from.getTime()}
              style={styles.column}
              onPress={() => {
                haptic.tap();
                onSelect(i === selected ? null : i);
              }}
              accessibilityRole="button"
              accessibilityLabel={describe(bar)}
              aria-selected={i === selected}>
              <Column bar={bar} top={data.top} index={i} play={play} dim={selected !== null && i !== selected} />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={styles.labels} aria-hidden>
        {labels.map((label, i) => (
          <View key={i} style={styles.slot}>
            <Text style={[styles.label, i === (selected ?? labels.length - 1) && styles.current]} numberOfLines={1}>
              {label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { height: HEIGHT + 10, justifyContent: 'flex-end' },
  level: { position: 'absolute', left: 0, right: 0, height: 0, flexDirection: 'row', alignItems: 'center' },
  line: { flex: 1, height: 1, backgroundColor: colors.divider },
  axis: { width: AXIS, paddingLeft: 8, fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  columns: { flexDirection: 'row', height: HEIGHT + 10, marginRight: AXIS },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '64%', maxWidth: 30, gap: PART_GAP, overflow: 'hidden', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  dim: { opacity: 0.35 },
  part: { flexBasis: 0, minHeight: 3 },
  none: { width: '64%', maxWidth: 30, height: 3, backgroundColor: colors.cardBorder },
  labels: { flexDirection: 'row', height: 20, marginTop: 6, marginRight: AXIS },
  slot: { flex: 1, alignItems: 'center' },
  /** Mais largo que a barra: o nome do mês passa por cima do vizinho, que está vazio. */
  label: { width: 64, textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  current: { color: colors.text },
});
