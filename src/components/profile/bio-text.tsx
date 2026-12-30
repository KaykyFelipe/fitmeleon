import { useState } from 'react';
import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { BIO_PREVIEW_LINES } from '@/profile/bio';
import { fonts, themed } from '@/theme';

/** A bio no perfil: três linhas e, se ela for maior, "ver mais". */
export function BioText({ text }: { text: string }) {
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  /** A altura do que aparece e a do texto inteiro. */
  const [seen, setSeen] = useState(0);
  const [whole, setWhole] = useState(0);
  const long = whole > seen + 4 && seen > 0;
  return (
    <View>
      <Text style={styles.text} numberOfLines={open ? undefined : BIO_PREVIEW_LINES} onLayout={(e) => !open && setSeen(e.nativeEvent.layout.height)}>
        {text}
      </Text>
      {/* Só para medir. */}
      <Text style={[styles.text, styles.ghost]} onLayout={(e) => setWhole(e.nativeEvent.layout.height)} aria-hidden accessible={false}>
        {text}
      </Text>
      {(long || open) && (
        <Pressable style={styles.more} hitSlop={10} onPress={() => setOpen((o) => !o)} accessibilityRole="button">
          <Text style={styles.moreText}>{open ? 'ver menos' : 'ver mais'}</Text>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.text },
  ghost: { position: 'absolute', left: 0, right: 0, top: 0, opacity: 0, pointerEvents: 'none' },
  more: { alignSelf: 'flex-start', paddingTop: 2 },
  moreText: { fontFamily: fonts.bodySemiBold, fontSize: 13, lineHeight: 19, color: colors.textSecondary },
}));
