import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { useReduceMotion } from '@/lib/motion';
import { fonts, mix, themed, TIME, useTheme } from '@/theme';

const LETTERS = ['A', 'B', 'C'];
const GUIDE = [
  { name: 'Sozinho', text: 'Faz a série, descansa e repete.' },
  { name: 'Bi-set', text: 'Faz os dois seguidos, sem parar. Só descansa no fim.' },
  { name: 'Tri-set', text: 'Faz os três seguidos, sem parar. Só descansa no fim.' },
];

/** O que acontece em duas voltas, em desenho: os exercícios colados e o descanso no fim. */
export function ComboGuide({ size, color }: { size: number; color: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const { name, text } = GUIDE[Math.min(size, 3) - 1];
  const round = LETTERS.slice(0, size);
  return (
    <View style={[styles.box, { borderColor: mix(color, colors.background, 0.6) }]} accessible accessibilityLabel={`${name}. ${text}`}>
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.text}>{text}</Text>
      <View style={styles.line}>
        {[0, 1].map((turn) => (
          <View key={turn} style={styles.turn}>
            <View style={styles.together}>
              {round.map((letter, i) => (
                <Animated.View
                  key={letter} entering={reduce ? undefined : FadeIn.duration(TIME.fade)} layout={reduce ? undefined : LinearTransition.duration(TIME.fade)}
                  style={[styles.step, { backgroundColor: mix(color, colors.background, i * 0.22) }, i === 0 && styles.left, i === size - 1 && styles.right]}>
                  <Text style={styles.letter} maxFontSizeMultiplier={1.1}>
                    {letter}
                  </Text>
                </Animated.View>
              ))}
            </View>
            <View style={styles.rest}>
              <MaterialCommunityIcons name="timer-sand" size={15} color={colors.textSecondary} />
            </View>
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <MaterialCommunityIcons name="timer-sand" size={14} color={colors.textSecondary} />
        <Text style={styles.small}>é o descanso</Text>
      </View>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  box: { padding: 14, gap: 4, borderRadius: 20, borderWidth: 1.5, backgroundColor: colors.panel },
  name: { fontFamily: fonts.title, fontSize: 18, lineHeight: 23, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.soft },
  line: { flexDirection: 'row', gap: 6, marginTop: 8 },
  turn: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  together: { flex: 1, flexDirection: 'row', gap: 2 },
  step: { flex: 1, height: 38, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  left: { borderTopLeftRadius: 14, borderBottomLeftRadius: 14 },
  right: { borderTopRightRadius: 14, borderBottomRightRadius: 14 },
  letter: { fontFamily: fonts.title, fontSize: 16, color: colors.onColor },
  rest: { width: 26, height: 38, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.glassStrong, alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  small: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
}));
