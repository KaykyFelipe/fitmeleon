import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import type { Bar, Bars } from '@/profile/panel';
import { fonts, themed, TIME, useTheme } from '@/theme';

const HEIGHT = 132;
const PART_GAP = 2;
/** Uma data a cada três colunas: todas não cabem. */
const EVERY = 3;

function Column({ bar, top, index, dim }: { bar: Bar; top: number; index: number; dim: boolean }) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const full = Math.max(4 * bar.parts.length + PART_GAP * (bar.parts.length - 1), (bar.value / top) * HEIGHT);
  const grown = useSharedValue(0);
  useEffect(() => {
    if (!reduce) grown.set(withDelay(index * 40, withTiming(1, { duration: TIME.trace, easing: Easing.out(Easing.cubic) })));
  }, [grown, index, reduce]);
  const style = useAnimatedStyle(() => ({ height: full * (reduce ? 1 : grown.get()) }));
  if (bar.value === 0) return <View style={styles.none} />;
  return (
    <Animated.View style={[styles.bar, dim && styles.dim, style]}>
      {/* A primeira modalidade fica embaixo, sempre na mesma ordem. */}
      {[...bar.parts].reverse().map(({ modality, value }) => (
        // Pela parte do total: somando menos de 1, o flexGrow deixaria a coluna solta no ar.
        <View key={modality} style={[styles.part, { flexGrow: (value / bar.value) * 100, backgroundColor: modalities[modality].color }]} />
      ))}
    </Animated.View>
  );
}

type Props = {
  data: Bars;
  /** Data curta embaixo da coluna. */
  label: (bar: Bar) => string;
  selected: number | null;
  onSelect: (index: number | null) => void;
  /** O que o leitor de tela diz de cada coluna. */
  describe: (bar: Bar) => string;
};

/** Doze colunas empilhadas por modalidade; as de antes do período ficam apagadas. Tocar em uma mostra os números dela; tocar de novo volta ao total. */
export function BarsChart({ data, label, selected, onSelect, describe }: Props) {
  const styles = useStyles();
  const levels = [data.top, data.top / 2, 0].map((value) => ({ value, text: `${formatNumber(value)}${value === data.top ? ` ${data.unit}` : ''}` }));
  const gutter = Math.max(...levels.map((l) => l.text.length)) * 6.5 + 6;
  return (
    <View>
      <View style={styles.plot}>
        {levels.map(({ value, text }) => (
          <View key={value} style={[styles.level, { bottom: (value / data.top) * HEIGHT }]}>
            <Text style={[styles.axis, { width: gutter }]} numberOfLines={1} maxFontSizeMultiplier={1.2} aria-hidden>
              {text}
            </Text>
            <View style={styles.line} />
          </View>
        ))}
        <View style={[styles.columns, { marginLeft: gutter }]}>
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
              <Column bar={bar} top={data.top} index={i} dim={selected === null ? bar.old : i !== selected} />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={[styles.labels, { marginLeft: gutter }]} aria-hidden>
        {data.bars.map((bar, i) => (
          <View key={bar.from.getTime()} style={styles.slot}>
            {i % EVERY === 0 && (
              <View style={styles.wide}>
                <Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                  {label(bar)}
                </Text>
              </View>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  plot: { height: HEIGHT + 10, justifyContent: 'flex-end' },
  level: { position: 'absolute', left: 0, right: 0, height: 0, flexDirection: 'row', alignItems: 'center' },
  line: { flex: 1, height: 1, backgroundColor: colors.veil },
  axis: { fontFamily: fonts.bodyMedium, fontSize: 11, lineHeight: 14, color: colors.textSecondary },
  columns: { flexDirection: 'row', height: HEIGHT + 10 },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '62%', maxWidth: 26, gap: PART_GAP, overflow: 'hidden', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  dim: { opacity: 0.35 },
  part: { flexBasis: 0, minHeight: 3 },
  none: { width: '62%', maxWidth: 26, height: 3, backgroundColor: colors.cardBorder },
  labels: { flexDirection: 'row', height: 18, marginTop: 6 },
  slot: { flex: 1, alignItems: 'center' },
  /** Mais largo que a coluna: passa por cima das vizinhas, que não têm data. */
  wide: { width: 64, alignItems: 'center' },
  label: { fontFamily: fonts.bodyMedium, fontSize: 11, lineHeight: 14, color: colors.textSecondary },
}));
