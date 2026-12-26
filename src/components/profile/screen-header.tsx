import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/pressable';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

/**
 * Topo das telas internas: voltar e título. `fallback` é para onde ir quando a tela foi aberta direto por um link.
 * `onBack` troca o que a seta faz. Com `right`, o título fica no centro e a ação, na outra ponta.
 */
export function ScreenHeader({ title, fallback = '/perfil', right, onBack }: {
  title: string; fallback?: Href; right?: ReactNode; onBack?: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.row, { paddingTop: insets.top + 8 }]}>
      <Pressable
        style={styles.back}
        onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace(fallback)))}
        accessibilityRole="button"
        accessibilityLabel="Voltar">
        <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
      </Pressable>
      <Text style={[styles.title, right !== undefined && styles.middle]} numberOfLines={right === undefined ? undefined : 1} accessibilityRole="header">
        {title}
      </Text>
      {right}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 8, width: '100%', maxWidth: 560, alignSelf: 'center' },
  back: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text },
  middle: { flex: 1, textAlign: 'center' },
}));
