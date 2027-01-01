import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import { fonts, mix, themed, TIME, useTheme } from '@/theme';

/** Com as pastas vazias, o convite para montar conversando. */
export function TalkInvite({ color, onPress }: { color: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  return (
    <Animated.View entering={reduce ? undefined : FadeInDown.duration(TIME.swap).delay(350)} style={styles.place}>
      <Tap style={[styles.card, { borderColor: color, backgroundColor: mix(color, colors.card, 0.86) }]} onPress={onPress}>
        <View style={styles.words}>
          <Text style={styles.title} maxFontSizeMultiplier={1.2}>
            Montar com o Leon
          </Text>
          <Text style={styles.text} maxFontSizeMultiplier={1.2}>
            Ele pergunta, você responde
          </Text>
        </View>
        <View style={[styles.round, { backgroundColor: color }]}>
          <MaterialCommunityIcons name="arrow-right" size={22} color={colors.onColor} />
        </View>
      </Tap>
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  place: { marginTop: 14 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 66, paddingHorizontal: 16, borderRadius: 20, borderCurve: 'continuous', borderWidth: 1.5 },
  words: { flex: 1, gap: 1 },
  title: { fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 21, color: colors.text },
  text: { fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 18, color: colors.textSecondary },
  round: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
}));
