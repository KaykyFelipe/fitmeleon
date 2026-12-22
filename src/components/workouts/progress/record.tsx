import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme';

export const Record = ({ color }: { color: string }) => (
  <View style={[styles.record, { backgroundColor: color }]}>
    <MaterialCommunityIcons name="trophy" size={13} color={colors.onColor} />
    <Text style={styles.text}>Recorde</Text>
  </View>
);

const styles = StyleSheet.create({
  record: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  text: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: colors.onColor },
});
