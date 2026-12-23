import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { TextButton } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { Tap } from '@/components/tap';
import { ModalityIcon } from '@/components/workouts/activity-row';
import { Thumb } from '@/components/workouts/exercise-picker';
import { useMoveClock } from '@/components/workouts/move-figure';
import { recordsIn, type PanelRecord, type Period } from '@/profile/panel';
import type { Activity } from '@/profile/types';
import { colors, fonts, MIN_TOUCH, MODALITIES } from '@/theme';
import { relativeDay } from '@/workouts/describe';
import { openExercise } from '@/workouts/open-exercise';

const FIRST = 4;

const open = (r: PanelRecord) => (r.exercise ? openExercise(r.exercise) : router.push({ pathname: '/atividade/[id]', params: { id: r.activityId } }));

/** Marcas batidas no período. O exercício abre a evolução dele; corrida e WOD abrem a atividade. */
export function RecordsCard({ activities, period, now }: { activities: Activity[]; period: Period; now: Date }) {
  const clock = useMoveClock();
  const [all, setAll] = useState(false);
  const list = recordsIn(activities, period);
  return (
    <View style={card.box}>
      <Text style={card.title} accessibilityRole="header">
        Recordes
      </Text>
      {list.length === 0 && <Text style={card.text}>Nenhuma marca batida neste período. Aqui entram a maior carga de cada exercício, a corrida ou caminhada mais longa e os WODs que você marcar como recorde.</Text>}
      {(all ? list : list.slice(0, FIRST)).map((r) => (
        <Tap key={`${r.activityId}-${r.title}`} style={styles.row} onPress={() => open(r)}>
          {r.exercise ? (
            <Thumb name={r.exercise} color={MODALITIES[r.modality].color} clock={clock} />
          ) : (
            <View style={styles.icon}>
              <ModalityIcon modality={r.modality} kind={r.kind} size={MIN_TOUCH} />
            </View>
          )}
          <View style={styles.flex}>
            <Text style={styles.name}>{r.title}</Text>
            <Text style={card.text}>{[relativeDay(r.at, now), r.times > 1 && `${r.times} recordes`].filter(Boolean).join(' · ')}</Text>
          </View>
          <View style={styles.numbers}>
            <Text style={styles.value}>{r.value}</Text>
            {r.gain && <Text style={card.text}>{r.gain}</Text>}
          </View>
        </Tap>
      ))}
      {list.length > FIRST && <TextButton label={all ? 'Mostrar menos' : `Ver todos os ${list.length}`} onPress={() => setAll(!all)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 },
  /** Mesma largura do boneco, para os nomes ficarem alinhados. */
  icon: { width: 64, alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text },
  numbers: { alignItems: 'flex-end', gap: 2 },
  value: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text },
});
