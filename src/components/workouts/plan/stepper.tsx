import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import type { IconName } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';

function Round({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Tap style={styles.round} onPress={onPress} accessibilityLabel={label}>
      <MaterialCommunityIcons name={icon} size={22} color={colors.text} />
    </Tap>
  );
}

/** Um número com menos e mais, em uma linha. `text` escreve o valor de outro jeito, como "1,5 km". */
export function Stepper({ title, value, text, onStep }: { title: string; value: number; text?: string; onStep: (up: boolean) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Text style={styles.title} maxFontSizeMultiplier={1.2} numberOfLines={1}>
        {title}
      </Text>
      <Round icon="minus" label={`Menos: ${title.toLowerCase()}`} onPress={() => onStep(false)} />
      <Text style={[styles.value, text !== undefined && styles.long]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} accessibilityLabel={`${title}: ${text ?? value}`} accessibilityLiveRegion="polite">
        {text ?? value}
      </Text>
      <Round icon="plus" label={`Mais: ${title.toLowerCase()}`} onPress={() => onStep(true)} />
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 58 },
  title: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 16, color: colors.text },
  round: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veil },
  value: { width: 68, textAlign: 'center', fontFamily: fonts.title, fontSize: 28, lineHeight: 36, color: colors.text, fontVariant: ['tabular-nums'] },
  long: { width: 86, fontSize: 20 },
}));
