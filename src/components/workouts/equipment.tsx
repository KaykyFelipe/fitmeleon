import { Text, View } from 'react-native';

import { Tap } from '@/components/tap';
import { fonts, mix, themed, useTheme } from '@/theme';
import { findExercise } from '@/workouts/catalog';

/** As variações de um exercício, uma por equipamento. Cada uma guarda a própria carga. */
export function EquipmentPills({ names, value, color, taken = [], onChange }: {
  names: string[];
  value: string;
  color: string;
  /** Já estão na ficha: não dá para trocar por elas. */
  taken?: string[];
  onChange: (name: string) => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Equipamento">
      {names.map((n) => {
        const on = n === value;
        const off = !on && taken.includes(n);
        const label = findExercise(n)?.equipment ?? n;
        return (
          <Tap key={n} onPress={() => onChange(n)} disabled={off} hitSlop={5} accessibilityRole="radio" aria-checked={on} accessibilityLabel={off ? `${label}, já está na ficha` : label}>
            <View style={[styles.pill, { borderColor: on ? color : colors.cardBorder, backgroundColor: on ? mix(color, colors.background, 0.78) : colors.card }, off && styles.off]}>
              <Text style={[styles.text, on && styles.on]} maxFontSizeMultiplier={1.2}>
                {label}
              </Text>
            </View>
          </Tap>
        );
      })}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  pill: { minHeight: 34, paddingHorizontal: 12, borderRadius: 17, borderWidth: 1.5, justifyContent: 'center' },
  off: { opacity: 0.4 },
  text: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary },
  on: { fontFamily: fonts.bodySemiBold, color: colors.text },
}));
