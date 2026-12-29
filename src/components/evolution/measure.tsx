import { Text, type StyleProp, type TextStyle } from 'react-native';

import { fonts, useTheme } from '@/theme';

/** Número grande com a unidade pequena: "9.551 kg", "47 min". Horas ficam inteiras: "15h13". */
export function Measure({ text, unitSize, style }: { text: string; unitSize: number; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  const [, number, unit] = /^([\d.,]+)\s?(\D+)$/.exec(text) ?? [null, text, ''];
  return (
    <Text style={style} numberOfLines={1} adjustsFontSizeToFit>
      {number}
      {unit !== '' && <Text style={{ fontFamily: fonts.bodyMedium, fontSize: unitSize, letterSpacing: 0, color: colors.textSecondary }}> {unit}</Text>}
    </Text>
  );
}
