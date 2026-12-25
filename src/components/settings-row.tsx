import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import type { IconName } from '@/components/onboarding/controls';
import { fonts, themed, useTheme } from '@/theme';

type Props = { icon: IconName; label: string; hint?: string; onPress?: () => void; right?: ReactNode };

/** Uma linha das Configurações: ícone, nome, explicação e, à direita, a seta ou uma chave. */
export function SettingsRow({ icon, label, hint, onPress, right }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={styles.row} onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}>
      <MaterialCommunityIcons name={icon} size={22} color={colors.textSecondary} />
      <View style={styles.flex}>
        <Text style={styles.label}>{label}</Text>
        {hint && <Text style={styles.hint}>{hint}</Text>}
      </View>
      {right ?? (onPress && <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />)}
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, paddingVertical: 8 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
}));
