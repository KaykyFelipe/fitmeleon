import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { modalityLabel } from '@/components/profile/modality-picker';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import type { DayCell } from '@/profile/stats';
import { fonts, SHOW, STAGGER, themed, useTheme } from '@/theme';
import { back, part } from './pace';
import { DAY_ROW } from './place';

const LETTERS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const NAMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
const BALL = 34;

function Day({ cell, i, licked, clock }: { cell: DayCell; i: number; licked: boolean; clock: SharedValue<number> }) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const start = licked ? SHOW.touch + SHOW.lick : SHOW.days + i * STAGGER;
  const lit = useAnimatedStyle(() => {
    const k = part(clock.get(), start, start + (licked ? 380 : 260));
    return { opacity: k > 0 ? 1 : 0, transform: [{ scale: k > 0 ? 0.4 + 0.6 * back(k) : 0 }] };
  });
  // A onda que sai do dia que acabou de acender.
  const wave = useAnimatedStyle(() => {
    const k = part(clock.get(), start, start + 560);
    return { opacity: k > 0 ? 0.7 * (1 - k) : 0, transform: [{ scale: 1 + k * 1.1 }] };
  });
  const color = cell.modality ? modalities[cell.modality].color : colors.divider;
  return (
    <View style={styles.column}>
      <Text style={[styles.letter, cell.today && styles.now]} maxFontSizeMultiplier={1.2}>
        {LETTERS[i]}
      </Text>
      <View style={[styles.ball, cell.future ? styles.future : styles.past]}>
        {cell.today && <View style={styles.today} />}
        {cell.modality && (
          <>
            {licked && <Animated.View style={[styles.fill, { backgroundColor: color }, wave]} />}
            <Animated.View style={[styles.fill, { backgroundColor: color }, lit]}>
              <MaterialCommunityIcons name={MODALITY_ICON[cell.modality]} size={19} color={colors.onColor} />
            </Animated.View>
          </>
        )}
      </View>
    </View>
  );
}

/** Os sete dias da semana, cada um na cor e no ícone do treino. `target` é o que o camaleão acende. */
export function WeekDays({ week, target, clock }: { week: DayCell[]; target: number | null; clock: SharedValue<number> }) {
  const styles = useStyles();
  const said = week.map((d, i) => (d.future ? null : `${NAMES[i]}${d.today ? ', hoje' : ''}: ${d.modality ? modalityLabel(d.modality) : 'sem treino'}`)).filter(Boolean);
  return (
    <View style={styles.card} accessible accessibilityLabel={`Nesta semana. ${said.join('. ')}`}>
      {week.map((cell, i) => (
        <Day key={i} cell={cell} i={i} licked={target === i} clock={clock} />
      ))}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  card: {
    height: DAY_ROW, flexDirection: 'row', paddingHorizontal: 9, borderRadius: 24, borderCurve: 'continuous',
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder,
  },
  column: { flex: 1, alignItems: 'center' },
  letter: { marginTop: 13, height: 20, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  now: { fontFamily: fonts.titleMedium, color: colors.text },
  ball: { marginTop: 11, width: BALL, height: BALL, borderRadius: BALL / 2, alignItems: 'center', justifyContent: 'center' },
  past: { backgroundColor: colors.divider },
  future: { borderWidth: 1.5, borderColor: colors.cardBorder },
  today: { position: 'absolute', width: BALL + 8, height: BALL + 8, borderRadius: BALL, borderWidth: 2, borderColor: colors.text },
  fill: { position: 'absolute', width: BALL, height: BALL, borderRadius: BALL / 2, alignItems: 'center', justifyContent: 'center' },
}));
