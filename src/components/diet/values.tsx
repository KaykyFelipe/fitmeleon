import { Text, View } from 'react-native';

import { formatNumber } from '@/lib/format';
import type { Values } from '@/nutrition/foods';
import { fonts, themed } from '@/theme';

const NAMES = [['Calorias', 'kcal'], ['Proteína', 'g'], ['Carboidrato', 'g'], ['Gordura', 'g']] as const;

/** Calorias, proteína, carboidrato e gordura em uma linha. */
export function ValuesRow({ v }: { v: Values }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {NAMES.map(([name, unit], i) => (
        <View key={name} style={styles.cell} accessible accessibilityLabel={`${name}: ${formatNumber(v[i]!, 0)} ${unit}`}>
          <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>
            {/* Abaixo de 10 g, uma casa ainda muda alguma coisa. */}
            {formatNumber(v[i]!, i > 0 && v[i]! < 10 ? 1 : 0)}
            <Text style={styles.unit}> {unit}</Text>
          </Text>
          <Text style={styles.name} numberOfLines={1} maxFontSizeMultiplier={1.1}>
            {name}
          </Text>
        </View>
      ))}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  row: { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 6, borderRadius: 18, backgroundColor: colors.card },
  cell: { flex: 1, alignItems: 'center' },
  value: { fontFamily: fonts.title, fontSize: 19, lineHeight: 24, letterSpacing: -0.3, color: colors.text, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: fonts.bodyMedium, fontSize: 11.5, letterSpacing: 0, color: colors.textSecondary },
  name: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
}));
