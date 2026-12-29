import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, View } from 'react-native';

import type { IconName } from '@/components/onboarding/controls';
import { useTheme } from '@/theme';

/** Círculo com contorno e ícone na cor, como os do menu lateral. */
export function Disc({ icon, color, size = 46, lit = true }: { icon: IconName; color: string; size?: number; /** O brilho em volta, no modo escuro. */ lit?: boolean }) {
  const { colors, dark } = useTheme();
  return (
    <View
      style={[
        styles.disc,
        { width: size, height: size, borderRadius: size / 2, borderColor: color, backgroundColor: colors.background },
        dark && lit && { boxShadow: `0 0 13px -1px ${color}8c` },
      ]}>
      <MaterialCommunityIcons name={icon} size={Math.round(size * 0.46)} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({ disc: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 } });
