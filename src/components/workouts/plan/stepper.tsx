import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import type { IconName } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { fonts, themed, useTheme } from '@/theme';

function Round({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Tap style={styles.round} hitSlop={6} onPress={onPress} accessibilityLabel={label}>
      <MaterialCommunityIcons name={icon} size={22} color={colors.text} />
    </Tap>
  );
}

/** Um número com menos e mais, em um quadro só dele. `text` escreve o valor de outro jeito, como "1,5 km". */
export function Stepper({ title, value, text, onStep }: { title: string; value: number; text?: string; onStep: (up: boolean) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.box}>
      <Text style={styles.title} maxFontSizeMultiplier={1.2}>
        {title}
      </Text>
      <View style={styles.row}>
        <Round icon="minus" label={`Menos: ${title.toLowerCase()}`} onPress={() => onStep(false)} />
        <Text style={[styles.value, text !== undefined && styles.long]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} accessibilityLabel={`${title}: ${text ?? value}`} accessibilityLiveRegion="polite">
          {text ?? value}
        </Text>
        <Round icon="plus" label={`Mais: ${title.toLowerCase()}`} onPress={() => onStep(true)} />
      </View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  /** Em tela estreita, um embaixo do outro. */
  box: { flexGrow: 1, flexShrink: 1, flexBasis: 140, padding: 8, paddingTop: 10, gap: 4, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  title: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veil },
  value: { flex: 1, minWidth: 0, textAlign: 'center', fontFamily: fonts.title, fontSize: 28, lineHeight: 36, color: colors.text, fontVariant: ['tabular-nums'] },
  long: { fontSize: 18 },
}));
