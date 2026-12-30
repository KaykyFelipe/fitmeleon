import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import { Tap } from '@/components/tap';
import type { NameCheck } from '@/profile/username-check';
import { fonts, themed, useTheme } from '@/theme';

/** Embaixo do campo do @: se está livre e, quando não está, opções que estão. */
export function NameVerdict({ name, check, ideas, onPick, center = false }: { name: string; check: NameCheck; ideas: string[]; onPick: (name: string) => void; center?: boolean }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const free = check.state === 'free';
  const text = {
    empty: '', same: '', checking: 'Conferindo…', free: `@${name} está livre`, taken: `@${name} já é de outra pessoa`,
    unknown: 'Não deu para conferir agora. A gente confere ao salvar.', bad: check.state === 'bad' ? check.why : '',
  }[check.state];
  return (
    <View style={styles.area}>
      <View style={[styles.line, center && styles.center]} accessibilityLiveRegion="polite">
        {free && <MaterialCommunityIcons name="check-circle" size={17} color={colors.action} />}
        <Text style={[styles.text, free && styles.good, (check.state === 'taken' || check.state === 'bad') && styles.wrong]}>{text}</Text>
      </View>
      {ideas.length > 0 && (
        <View style={[styles.ideas, center && styles.center]}>
          {ideas.map((idea) => (
            <Tap key={idea} style={styles.idea} hitSlop={4} onPress={() => onPick(idea)} accessibilityLabel={`Usar @${idea}`}>
              <Text style={styles.ideaText}>@{idea}</Text>
            </Tap>
          ))}
        </View>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  area: { gap: 10 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 20 },
  center: { justifyContent: 'center' },
  text: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.textSecondary },
  good: { color: colors.action },
  wrong: { color: colors.alert },
  ideas: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  idea: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 19, backgroundColor: colors.veil },
  ideaText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
}));
