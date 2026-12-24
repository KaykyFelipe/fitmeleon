import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { fonts, themed } from '@/theme';

/** Alto dos cartões da Evolução: o nome e, à direita, um texto curto ou outra peça. */
export function CardHead({ title, side }: { title: string; side?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.head}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {typeof side === 'string' ? <Text style={styles.side}>{side}</Text> : side}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  title: { flexShrink: 1, fontFamily: fonts.titleMedium, fontSize: 17, lineHeight: 24, color: colors.text },
  side: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
}));
