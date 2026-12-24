import { Text, View } from 'react-native';

import { Tap } from '@/components/tap';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import type { Box } from './canvas';
import { Tube } from './tube';

type Props = {
  /** O mesmo desenho da tela cheia, apagado. */
  path: string;
  box: Box;
  width?: number;
  title: string;
  text?: string;
  action?: { label: string; onPress: () => void; color?: string };
};

/** Tela vazia: o desenho em vidro, uma frase que diz como acender e, se couber, um botão. */
export function Empty({ path, box, width = 120, title, text, action }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.box}>
      <Tube path={path} box={box} width={width} color={colors.glass} on={false} stroke={4} />
      <View style={styles.words}>
        <Text style={styles.title}>{title}</Text>
        {text && <Text style={styles.text}>{text}</Text>}
      </View>
      {action && (
        <Tap style={[styles.button, action.color ? { backgroundColor: action.color } : null]} onPress={action.onPress}>
          <Text style={styles.label}>{action.label}</Text>
        </Tap>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  box: { alignItems: 'center', gap: 18, paddingVertical: 24, paddingHorizontal: 12 },
  words: { alignItems: 'center', gap: 4 },
  title: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text, textAlign: 'center' },
  text: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
  button: { minHeight: MIN_TOUCH + 4, paddingHorizontal: 24, borderRadius: 24, backgroundColor: colors.action, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.onColor },
}));
