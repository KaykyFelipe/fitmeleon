import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CardHead } from '@/components/evolution/card-head';
import { Spark } from '@/components/evolution/spark';
import { TextButton } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { Tap } from '@/components/tap';
import { Thumb } from '@/components/workouts/exercise-picker';
import { useMoveClock } from '@/components/workouts/move-figure';
import type { Activity } from '@/profile/types';
import { colors, fonts, MODALITIES } from '@/theme';
import { openExercise } from '@/workouts/open-exercise';
import { MAX_POINTS, METRICS, metricsOf, pointsOf, trained } from '@/workouts/progress';

const FIRST = 3;

/** Exercícios treinados há menos tempo, com o último número e o caminho até ele. Some enquanto não há treino de musculação. */
export function ProgressSection({ activities }: { activities: Activity[] }) {
  const clock = useMoveClock();
  const [all, setAll] = useState(false);
  const { color } = MODALITIES.gym;
  const list = trained(activities);
  if (list.length === 0) return null;

  return (
    <View style={[card.box, styles.box]}>
      <CardHead title="Evolução por exercício" />
      <Text style={card.text}>O melhor do último treino e quanto mudou nos últimos {MAX_POINTS}.</Text>
      {(all ? list : list.slice(0, FIRST)).map((t) => {
        const metric = metricsOf(t.sessions)[0];
        if (!metric) return null;
        const values = pointsOf(metric, t.sessions).slice(-MAX_POINTS).map((p) => p.value);
        const diff = Math.round((values[values.length - 1] - values[0]) * 100) / 100;
        const number = (n: number) => `${n.toLocaleString('pt-BR')} ${METRICS[metric].unit}`;
        return (
          <Tap key={t.id} style={styles.row} onPress={() => openExercise(t.name)}>
            <Thumb name={t.name} color={color} clock={clock} />
            <View style={styles.flex}>
              <Text style={styles.name}>{t.name}</Text>
              <Text style={card.text}>
                {number(values[values.length - 1])}
                {diff !== 0 && ` (${diff > 0 ? '+' : '−'}${number(Math.abs(diff))})`}
              </Text>
            </View>
            <Spark values={values} color={color} />
          </Tap>
        );
      })}
      {list.length > FIRST && <TextButton label={all ? 'Mostrar menos' : `Ver todos os ${list.length}`} onPress={() => setAll(!all)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8, paddingVertical: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  flex: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 20, color: colors.text },
});
