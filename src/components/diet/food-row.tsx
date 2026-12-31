import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { formatNumber } from '@/lib/format';
import { fonts, themed, useTheme } from '@/theme';
import { FoodArt } from './art';

type Props = {
  art: string;
  name: string;
  /** "2 fatias", embaixo do nome. */
  note: string;
  /** Aviso do que a pessoa evita. */
  warning?: string | null;
  kcal?: number;
  /** No lugar da seta. `null`: nada. */
  end?: ReactNode;
  /** Mais baixa, para listas longas. */
  small?: boolean;
  onPress?: () => void;
  label?: string;
};

/** Um alimento em uma lista. */
export function FoodRow({ art, name, note, warning, kcal, end, small = false, onPress, label }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={({ pressed }) => [styles.row, small && styles.low, pressed && styles.pressed]} onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={label ?? `${name}, ${note}${kcal === undefined ? '' : `, ${Math.round(kcal)} calorias`}${warning ? `. ${warning}` : ''}`}>
      <FoodArt art={art} size={small ? 44 : 52} />
      <View style={styles.words}>
        <Text style={styles.name} numberOfLines={2} maxFontSizeMultiplier={1.3}>
          {name}
        </Text>
        <Text style={styles.note} numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {note}
        </Text>
        {warning && (
          <Text style={styles.warning} numberOfLines={1} maxFontSizeMultiplier={1.3}>
            {warning}
          </Text>
        )}
      </View>
      {kcal !== undefined && (
        <Text style={styles.kcal} maxFontSizeMultiplier={1.2}>
          {formatNumber(kcal, 0)}
          <Text style={styles.unit}> kcal</Text>
        </Text>
      )}
      {end !== undefined ? end : (onPress && <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} style={styles.arrow} />)}
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  row: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 16, paddingVertical: 7 },
  low: { minHeight: 50, paddingVertical: 4 },
  pressed: { backgroundColor: colors.pressed },
  words: { flex: 1, minWidth: 0 },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 21, color: colors.text },
  note: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: colors.textSecondary },
  warning: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 17, color: colors.alert },
  kcal: { fontFamily: fonts.bodySemiBold, fontSize: 17, color: colors.text, fontVariant: ['tabular-nums'] },
  unit: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  arrow: { marginHorizontal: -4 },
}));
