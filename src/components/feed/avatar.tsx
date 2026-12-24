import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme';

export const AVATAR = 44;

/** Quem escreveu, com o aro aceso na cor do post. A foto da pessoa entra quando o perfil tiver uma. */
export function Avatar({ name, color, size = AVATAR }: { name: string; color?: string; size?: number }) {
  return (
    <View
      style={[
        styles.face,
        { width: size, height: size, borderRadius: size / 2 },
        color ? { boxShadow: `0 0 0 2px ${colors.background}, 0 0 0 4px ${color}, 0 0 14px 3px ${color}66` } : null,
      ]}
      aria-hidden>
      <Text style={[styles.letter, { fontSize: size * 0.4, lineHeight: size * 0.52 }]} maxFontSizeMultiplier={1}>
        {name.charAt(0).toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#1c1f23' },
  letter: { fontFamily: fonts.title, color: colors.text },
});
