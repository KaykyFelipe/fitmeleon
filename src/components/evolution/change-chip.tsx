import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import type { Change } from '@/profile/panel';
import { colors, fonts } from '@/theme';

/** Quanto mudou sobre o período anterior. Sem verde nem vermelho: treinar menos pode ser o plano. */
export function ChangeChip({ change }: { change: Change }) {
  return (
    <View style={styles.chip}>
      {change.way !== 0 && <MaterialCommunityIcons name={change.way > 0 ? 'arrow-top-right' : 'arrow-bottom-right'} size={14} color={colors.text} />}
      <Text style={styles.text} numberOfLines={1}>
        {change.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-start', minHeight: 24, paddingHorizontal: 8, borderRadius: 12, backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  text: { fontFamily: fonts.bodySemiBold, fontSize: 12.5, lineHeight: 17, color: colors.text },
});
