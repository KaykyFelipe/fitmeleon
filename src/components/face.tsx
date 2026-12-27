import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fonts, themed, useTheme } from '@/theme';

type Props = {
  name: string;
  url: string | null | undefined;
  size: number;
  /** Fundo e letra de quem não tem foto. */
  ground?: string;
  ink?: string;
};

/** O rosto redondo da pessoa: a foto ou, sem ela, a inicial do nome. Quem lê a tela já ouve o nome ao lado. */
export function Face({ name, url, size, ground, ink }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [failed, setFailed] = useState<string | null>(null);
  const letter = name.trim().charAt(0).toUpperCase();
  return (
    <View style={[styles.face, { width: size, height: size, borderRadius: size / 2 }, ground ? { backgroundColor: ground } : null]} aria-hidden>
      {letter ? (
        <Text style={[styles.letter, { fontSize: size * 0.4, lineHeight: size * 0.52 }, ink ? { color: ink } : null]} maxFontSizeMultiplier={1}>
          {letter}
        </Text>
      ) : (
        <MaterialCommunityIcons name="account" size={size * 0.46} color={colors.textSecondary} />
      )}
      {/* Por cima da inicial: enquanto carrega, ela segura o lugar. */}
      {url && failed !== url && <Image source={url} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} cachePolicy="memory-disk" recyclingKey={url} onError={() => setFailed(url)} />}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  face: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: colors.face },
  letter: { fontFamily: fonts.title, color: colors.text },
}));
