import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { Tap } from '@/components/tap';
import { ModalityIcon } from '@/components/workouts/activity-row';
import { recordsIn, type PanelRecord, type Period } from '@/profile/panel';
import type { Activity } from '@/profile/types';
import { fonts, themed } from '@/theme';
import { relativeDay } from '@/workouts/describe';
import { openExercise } from '@/workouts/open-exercise';
import { CardHead } from './card-head';

const FIRST = 5;

const open = (r: PanelRecord) => (r.exercise ? openExercise(r.exercise) : router.push({ pathname: '/atividade/[id]', params: { id: r.activityId } }));

/** Marcas batidas no período. O exercício abre a evolução dele; corrida e WOD abrem a atividade. */
export function RecordsCard({ activities, period, now }: { activities: Activity[]; period: Period; now: Date }) {
  const card = useCard();
  const styles = useStyles();
  const [all, setAll] = useState(false);
  const list = recordsIn(activities, period);
  // Um botão para mostrar só mais um ocuparia o lugar dele.
  const first = list.length > FIRST + 1 ? FIRST : list.length;
  return (
    <View style={[card.box, styles.box]}>
      <CardHead title="Recordes" side={list.length > 0 ? `${list.length} no período` : undefined} />
      {list.length === 0 && <Text style={card.text}>Nenhuma marca batida neste período. Aqui entram a maior carga de cada exercício, a corrida ou caminhada mais longa e os WODs que você marcar como recorde.</Text>}
      <View>
        {(all ? list : list.slice(0, first)).map((r, i) => (
          <Tap key={`${r.activityId}-${r.title}`} style={[styles.row, i > 0 && styles.line]} onPress={() => open(r)}>
            <ModalityIcon modality={r.modality} kind={r.kind} size={36} />
            <View style={styles.flex}>
              <Text style={styles.name}>{r.title}</Text>
              <Text style={styles.small}>{[relativeDay(r.at, now), r.times > 1 && `${r.times} recordes`].filter(Boolean).join(' · ')}</Text>
            </View>
            <View style={styles.numbers}>
              <Text style={styles.value}>{r.value}</Text>
              {r.gain && <Text style={[styles.small, styles.gain]}>{r.gain}</Text>}
            </View>
          </Tap>
        ))}
      </View>
      {list.length > first && <TextButton label={all ? 'Mostrar menos' : `Ver todos os ${list.length}`} onPress={() => setAll(!all)} />}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  box: { gap: 6, paddingVertical: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8 },
  line: { borderTopWidth: 1, borderTopColor: colors.veil },
  flex: { flex: 1 },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 14.5, lineHeight: 19, color: colors.text },
  small: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  numbers: { alignItems: 'flex-end' },
  value: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text },
  gain: { color: colors.text },
}));
