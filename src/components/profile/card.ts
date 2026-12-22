import { StyleSheet } from 'react-native';

import { colors, fonts, MIN_TOUCH } from '@/theme';

/** Visual comum dos cartões do Perfil. */
export const card = StyleSheet.create({
  box: { backgroundColor: colors.card, borderRadius: 20, borderWidth: 1, borderColor: colors.cardBorder, padding: 16, gap: 12 },
  title: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
  outline: {
    minHeight: MIN_TOUCH, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center',
  },
  outlineText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
});
