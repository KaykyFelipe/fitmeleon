import { StyleSheet, Text, View } from 'react-native';

import { card } from '@/components/profile/card';
import { modalityLabel } from '@/components/profile/modality-picker';
import { WhenSeen } from '@/components/profile/seen';
import { compare, PERIODS, type Comparison, type Period } from '@/profile/panel';
import type { Activity } from '@/profile/types';
import { colors, fonts, MODALITIES, STAGGER } from '@/theme';
import { shortDate } from '@/workouts/describe';
import { ShareBar } from './share-bar';

function Row({ row, index, seen }: { row: Comparison; index: number; seen: boolean }) {
  const [now, before] = [row.format(row.now), row.format(row.before)];
  const top = Math.max(row.now, row.before);
  const diff = row.now - row.before;
  const change = now === before ? 'igual' : `${diff > 0 ? '+' : '−'}${row.format(Math.abs(diff))}`;
  const name = row.modality ? `${row.label}, ${modalityLabel(row.modality).toLowerCase()}` : row.label;
  return (
    <View style={styles.row} accessible accessibilityLabel={`${name}: agora ${now}, antes ${before}`}>
      <View style={styles.head}>
        <Text style={styles.name}>{name}</Text>
        <Text style={[styles.change, diff < 0 && styles.less]}>{change}</Text>
      </View>
      <View style={styles.line}>
        <Text style={styles.when}>Agora</Text>
        <ShareBar share={seen ? row.now / top : 0} color={row.modality ? MODALITIES[row.modality].color : colors.text} delay={index * STAGGER} />
        <Text style={styles.value}>{now}</Text>
      </View>
      <View style={styles.line}>
        <Text style={styles.when}>Antes</Text>
        <ShareBar thin share={seen ? row.before / top : 0} color={colors.glassStrong} delay={index * STAGGER} />
        <Text style={[styles.value, styles.old]}>{before}</Text>
      </View>
    </View>
  );
}

/** O período escolhido ao lado do anterior. Sem histórico que cubra os dois, explica o que falta. */
export function CompareCard({ activities, period, now }: { activities: Activity[]; period: Period; now: Date }) {
  const rows = compare(activities, period);
  const { before, history } = PERIODS.find((p) => p.value === period.id) ?? PERIODS[0];
  const first = activities.reduce((min, a) => (a.startAt < min ? a.startAt : min), now);
  return (
    <WhenSeen style={card.box}>
      {(seen) => (
        <>
          <View style={styles.title}>
            <Text style={card.title} accessibilityRole="header">
              Agora e antes
            </Text>
            <Text style={card.text}>
              {rows
                ? `Comparado com ${before}, até este mesmo dia ${period.id === '12m' ? 'do ano' : 'da semana'}.`
                : `Para comparar com ${before}, é preciso ter ${history} de histórico. O seu começa em ${shortDate(first, now)}.`}
            </Text>
          </View>
          {rows?.map((row, i) => <Row key={row.label} row={row} index={i} seen={seen} />)}
        </>
      )}
    </WhenSeen>
  );
}

const styles = StyleSheet.create({
  title: { gap: 2 },
  row: { gap: 4, paddingTop: 4 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 21, color: colors.text },
  change: { fontFamily: fonts.titleMedium, fontSize: 16, color: colors.text },
  less: { color: colors.textSecondary },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  when: { width: 42, fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  /** Largura fixa, para as duas barras terem a mesma régua. */
  value: { width: 68, textAlign: 'right', fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.text },
  old: { fontFamily: fonts.body, color: colors.textSecondary },
});
