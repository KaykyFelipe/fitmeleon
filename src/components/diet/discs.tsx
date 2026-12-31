import { StyleSheet, Text, View } from 'react-native';
import Svg from 'react-native-svg';

import { CountUp } from '@/components/count-up';
import { Bar, CENTER, Dial, HEIGHT, R } from '@/components/training/day-discs';
import { formatNumber } from '@/lib/format';
import type { Goals } from '@/nutrition/diet';
import type { Values } from '@/nutrition/foods';
import { fonts, themed, useTheme } from '@/theme';

/** Centro de cada círculo, em parte da largura. */
const PLACES = [0.135, 0.378, 0.622, 0.865];
export const FIRST_DISC = PLACES[0]!;
const SLOT = 92;

/** O que a pessoa já comeu no dia. A volta de cada círculo mostra quanto falta para a meta. */
export function MacroDiscs({ eaten, goals, width }: { eaten: Values; goals: Goals; width: number }) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const { color } = modalities.meal;
  const discs = [
    { label: 'Calorias', value: eaten[0], goal: goals?.kcal, unit: 'kcal' },
    { label: 'Proteína', value: eaten[1], goal: goals?.proteinG, unit: 'g' },
    { label: 'Carboidrato', value: eaten[2], goal: goals?.carbsG, unit: 'g' },
    { label: 'Gordura', value: eaten[3], goal: goals?.fatG, unit: 'g' },
  ];
  return (
    <View style={{ width, height: HEIGHT }}>
      <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill} aria-hidden>
        <Bar from={-8} to={width + 8} />
        {discs.map((d, i) => (
          <Dial key={d.label} cx={PLACES[i]! * width} share={d.goal ? d.value / d.goal : 0} color={color} order={i} plain />
        ))}
      </Svg>
      {discs.map(({ label, value, goal, unit }, i) => {
        const n = Math.round(value);
        const size = n > 999 ? 16.5 : n > 99 ? 18 : 20;
        const of = goal === undefined ? unit : `de ${formatNumber(goal, 0)}${unit === 'g' ? ' g' : ''}`;
        return (
          <View key={label} style={[styles.disc, { left: PLACES[i]! * width - SLOT / 2 }]} accessible accessibilityLabel={`${label}: ${formatNumber(n, 0)} ${of}`}>
            <View style={styles.center}>
              <CountUp to={n} format={(k) => formatNumber(k, 0)} style={[styles.value, { fontSize: size, lineHeight: size + 4 }]} scale={1} />
              <Text style={styles.of} maxFontSizeMultiplier={1} numberOfLines={1}>
                {of}
              </Text>
            </View>
            <Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = themed(({ colors, dark }) => ({
  disc: { position: 'absolute', top: CENTER - R, width: SLOT, alignItems: 'center' },
  center: { width: R * 2, height: R * 2, alignItems: 'center', justifyContent: 'center' },
  value: { fontFamily: fonts.title, letterSpacing: -0.5, color: colors.text, fontVariant: ['tabular-nums'] },
  of: { fontFamily: fonts.bodyMedium, fontSize: 10, lineHeight: 12, color: dark ? '#b9bec4' : colors.textSecondary },
  label: { marginTop: 6, fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
}));
