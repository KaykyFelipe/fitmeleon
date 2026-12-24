import { Text, View } from 'react-native';

import { fonts, themed, useTheme } from '@/theme';

export const AVATAR = 40;

/** Quem escreveu, com o aro aceso na cor do post. A foto da pessoa entra quando o perfil tiver uma. */
export function Avatar({ name, color, size = AVATAR }: { name: string; color?: string; size?: number }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View
      style={[
        styles.face,
        { width: size, height: size, borderRadius: size / 2 },
        color ? { boxShadow: `0 0 0 1.5px ${colors.background}, 0 0 0 3px ${color}` } : null,
      ]}
      aria-hidden>
      <Text style={[styles.letter, { fontSize: size * 0.4, lineHeight: size * 0.52 }]} maxFontSizeMultiplier={1}>
        {name.charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  face: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.face },
  letter: { fontFamily: fonts.title, color: colors.text },
}));
