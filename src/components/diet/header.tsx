import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/pressable';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

export const leave = () => (router.canGoBack() ? router.back() : router.replace('/dieta'));

/** Topo das telas da dieta: voltar, título com uma linha embaixo e, se houver, os três pontinhos. */
export function DietHeader({ title, note, onMore, children }: { title?: string; note?: string; onMore?: () => void; children?: ReactNode }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 6 }]}>
      <Pressable style={styles.side} onPress={leave} accessibilityRole="button" accessibilityLabel="Voltar">
        <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
      </Pressable>
      {children ?? (
        <>
          <View style={styles.middle}>
            <Text style={styles.title} numberOfLines={1} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
              {title}
            </Text>
            {note && (
              <Text style={styles.note} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {note}
              </Text>
            )}
          </View>
          {onMore ? (
            <Pressable style={styles.side} onPress={onMore} accessibilityRole="button" accessibilityLabel="Mais opções">
              <MaterialCommunityIcons name="dots-horizontal" size={25} color={colors.text} />
            </Pressable>
          ) : (
            <View style={styles.side} />
          )}
        </>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 6, width: '100%', maxWidth: 560, alignSelf: 'center' },
  side: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  middle: { flex: 1, alignItems: 'center' },
  title: { fontFamily: fonts.titleMedium, fontSize: 21, lineHeight: 26, color: colors.text },
  note: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17, color: colors.textSecondary },
}));
