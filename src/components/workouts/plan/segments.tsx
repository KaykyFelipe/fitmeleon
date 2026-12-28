import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import type { IconName } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { fonts, mix, themed, useTheme } from '@/theme';

type Props<T> = { label: string; options: { value: T; text: string; icon?: IconName }[]; value: T | null; color: string; onChange: (value: T) => void };

/** Poucas escolhas em um trilho só, lado a lado. */
export function Segments<T extends string | number>({ label, options, value, color, onChange }: Props<T>) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.track} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <View key={o.value} style={styles.flex}>
            <Tap style={[styles.option, on && { backgroundColor: mix(color, colors.background, 0.55) }]} hitSlop={{ top: 4, bottom: 4 }} onPress={() => onChange(o.value)} accessibilityRole="radio" aria-checked={on} accessibilityLabel={o.text}>
              {o.icon && <MaterialCommunityIcons name={o.icon} size={18} color={on ? colors.text : colors.textSecondary} />}
              <Text style={[styles.text, on && styles.on]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                {o.text}
              </Text>
            </Tap>
          </View>
        );
      })}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1, minWidth: 0 },
  track: { flexDirection: 'row', padding: 3, borderRadius: 13, backgroundColor: colors.veil },
  option: { flexDirection: 'row', gap: 7, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.bodyMedium, fontSize: 14.5, color: colors.textSecondary },
  on: { fontFamily: fonts.bodySemiBold, color: colors.text },
}));
