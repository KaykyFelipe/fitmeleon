import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import { fonts, themed, useTheme } from '@/theme';
import { count, kg } from '@/workouts/describe';
import type { SetRecord } from '@/workouts/records';

const lineOf = ({ kind, weightKg, reps }: SetRecord) =>
  kind === 'load' ? `Maior carga: ${kg(weightKg)} × ${reps}` : weightKg > 0 ? `Maior série: ${reps} × ${kg(weightKg)}` : `Maior série: ${count(reps, 'repetição', 'repetições')}`;
const gainOf = ({ kind, gain }: SetRecord) => (kind === 'load' ? `+${kg(gain)}` : `+${gain} ${gain === 1 ? 'rep' : 'reps'}`);

/** O que a pessoa superou neste treino. */
export function RecordsCard({ records, color }: { records: SetRecord[]; color: string }) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  if (records.length === 0) return null;
  return (
    <View style={[styles.card, { borderColor: `${color}80`, backgroundColor: `${color}1f` }]}>
      <View style={styles.head}>
        <MaterialCommunityIcons name="trophy" size={18} color={lift(color, 0.25)} />
        <Text style={styles.title} accessibilityRole="header">
          {count(records.length, 'recorde', 'recordes')}
        </Text>
      </View>
      {records.map((r) => (
        <View key={`${r.exercise}.${r.kind}`} style={styles.row} accessible accessibilityLabel={`${r.exercise}. ${lineOf(r)}, ${gainOf(r)}`}>
          <View style={styles.words}>
            <Text style={styles.name} numberOfLines={1}>
              {r.exercise}
            </Text>
            <Text style={styles.line}>{lineOf(r)}</Text>
          </View>
          <View style={[styles.gain, { backgroundColor: color }]}>
            <Text style={[styles.gainText, { color: colors.onColor }]} maxFontSizeMultiplier={1.2}>
              {gainOf(r)}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  card: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: fonts.title, fontSize: 17, lineHeight: 22, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  words: { flex: 1, minWidth: 0 },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text },
  line: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 18, color: colors.soft, fontVariant: ['tabular-nums'] },
  gain: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  gainText: { fontFamily: fonts.title, fontSize: 13.5, lineHeight: 18, fontVariant: ['tabular-nums'] },
}));
