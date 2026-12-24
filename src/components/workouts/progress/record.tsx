import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import { fonts, themed, useTheme } from '@/theme';

export const Record = ({ color }: { color: string }) => {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.record, { backgroundColor: color }]}>
      <MaterialCommunityIcons name="trophy" size={13} color={colors.onColor} />
      <Text style={styles.text}>Recorde</Text>
    </View>
  );
};

const useStyles = themed(({ colors }) => ({
  record: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  text: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.onColor },
}));
