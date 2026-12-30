import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { VipSeal } from '@/components/profile/seal';
import { fonts, themed } from '@/theme';
import { Avatar } from './avatar';

/** Uma pessoa em uma lista: a foto, o nome, uma linha sobre ela e os botões. */
export function PersonRow({ id, name, text, children }: { id: string; name: string; text?: string; children?: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Avatar id={id} name={name} />
      <View style={styles.names}>
        <View style={styles.line}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <VipSeal id={id} />
        </View>
        {text ? (
          <Text style={styles.text} numberOfLines={1}>
            {text}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 },
  names: { flex: 1, minWidth: 0 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 15.5, lineHeight: 21, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
}));
