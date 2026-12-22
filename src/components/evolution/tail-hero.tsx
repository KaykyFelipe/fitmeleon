import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';

import { CountUp } from '@/components/count-up';
import { Tail, tailHeight } from '@/components/neon';
import { card } from '@/components/profile/card';
import { modalityLabel } from '@/components/profile/modality-picker';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { tail, usedIn, within, type Period } from '@/profile/panel';
import type { Activity } from '@/profile/types';
import { colors, fonts, MODALITIES } from '@/theme';

const WIDTH = 236;

/** A cauda do camaleão com os dias ou as semanas de treino do período. Use `key` com o período para ela acender de novo. */
export function TailHero({ activities, period }: { activities: Activity[]; period: Period }) {
  const pieces = tail(activities, period);
  const lit = pieces.filter(Boolean).length;
  const days = period.id === '4s';
  const [one, many] = days ? ['dia', 'dias'] : ['semana', 'semanas'];
  const list = within(activities, period);
  return (
    <View style={styles.box}>
      <View style={{ width: WIDTH, height: tailHeight(WIDTH) }}>
        <Tail pieces={pieces.map((m) => m && MODALITIES[m].color)} width={WIDTH} />
        <Text style={styles.today}>hoje</Text>
      </View>
      <View style={styles.words} accessible accessibilityLabel={`${lit} de ${pieces.length} ${many} com treino`}>
        <View style={styles.numbers}>
          <CountUp to={lit} style={styles.big} />
          <Text style={styles.of}>
            de {pieces.length} {many} com treino
          </Text>
        </View>
        <Text style={[card.text, styles.center]}>
          {lit === 0 ? `A cauda está apagada.\nCada ${one} de treino acende um pedaço.` : `Cada pedaço é ${days ? 'um dia' : 'uma semana'},\nna cor do que você mais treinou.`}
        </Text>
      </View>
      {lit > 0 && (
        <View style={styles.legend}>
          {usedIn(activities, period).map((m) => {
            const count = list.filter((a) => a.modality === m).length;
            return (
              <View key={m} style={styles.key} accessible accessibilityLabel={`${modalityLabel(m)}: ${count}`}>
                <MaterialCommunityIcons name={MODALITY_ICON[m]} size={18} color={MODALITIES[m].color} />
                <Text style={styles.keyText}>
                  {modalityLabel(m)} <Text style={styles.count}>{count}</Text>
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: 14, paddingTop: 18, paddingBottom: 6 },
  today: { position: 'absolute', right: -14, bottom: 8, fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.text },
  words: { alignItems: 'center', gap: 2 },
  numbers: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  big: { fontFamily: fonts.title, fontSize: 44, lineHeight: 52, color: colors.text },
  of: { flexShrink: 1, fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  center: { textAlign: 'center' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16, rowGap: 6 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  keyText: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary },
  count: { fontFamily: fonts.bodySemiBold, color: colors.text },
});
