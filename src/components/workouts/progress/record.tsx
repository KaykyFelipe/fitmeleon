import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import { fonts, themed, useTheme } from '@/theme';

/** `text`: o que foi superado, quando a tela mostra mais de um tipo. */
export const Record = ({ color, text = 'Recorde' }: { color: string; text?: string }) => {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.record, { backgroundColor: color }]} accessible accessibilityLabel={text === 'Recorde' ? text : `Recorde de ${text.toLowerCase()}`}>
      <MaterialCommunityIcons name="trophy" size={13} color={colors.onColor} />
      <Text style={styles.text}>{text}</Text>
    </View>
  );
};

const useStyles = themed(({ colors }) => ({
  record: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  text: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.onColor },
}));
