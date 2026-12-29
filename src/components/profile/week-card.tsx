import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { chartData, weekNumbers } from '@/profile/stats';
import type { Activity } from '@/profile/types';
import { fonts, themed, useTheme, type WorkoutModality } from '@/theme';
import { useCard } from './card';
import { modalityLabel, ModalityPicker } from './modality-picker';
import { WhenSeen } from './seen';
import { WeekChart } from './week-chart';

type Props = {
  activities: Activity[];
  now: Date;
  /** Na área de um esporte, o cartão é só dele e não pergunta a modalidade. */
  only?: WorkoutModality;
};

/** Esta semana: três números e o gráfico de 12 semanas da modalidade escolhida. */
export function WeekCard({ activities, now, only }: Props) {
  const { modalities } = useTheme();
  const card = useCard();
  const styles = useStyles();
  const [picked, setPicked] = useState<WorkoutModality | null>(null);
  // Começa na modalidade do último treino.
  const modality = only ?? picked ?? activities[0]?.modality ?? 'run';
  const data = chartData(activities, modality, now);
  const name = modalityLabel(modality);
  const empty = data.values.every((v) => v === 0);
  const summary = `${name}, últimas 12 semanas, em ${data.unit}: ${data.values.map((v) => Math.round(v * 10) / 10).join('; ')}`;

  return (
    <View style={card.box}>
      <View style={styles.header}>
        <Text style={card.title} accessibilityRole="header">
          Esta semana
        </Text>
        {!only && <ModalityPicker value={modality} onChange={setPicked} />}
      </View>

      <View style={styles.numbers}>
        {weekNumbers(activities, modality, now).map((n) => (
          <View key={n.label} style={styles.number}>
            <Text style={styles.label}>{n.label}</Text>
            <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
              {n.value}
            </Text>
          </View>
        ))}
      </View>

      <Text style={styles.label}>Últimas 12 semanas</Text>
      <WhenSeen style={styles.chart}>
        {(seen) =>
          empty ? (
            <View style={styles.empty}>
              <Text style={[card.text, styles.center]}>Nada de {name.toLowerCase()} por aqui ainda. O gráfico nasce no primeiro treino.</Text>
            </View>
          ) : (
            seen && (
              <WeekChart key={modality} data={data} color={modalities[modality].color} label={summary} duration={picked ? 550 : 1000} />
            )
          )
        }
      </WhenSeen>

      <Pressable style={card.outline} onPress={() => router.navigate('/evolucao')} accessibilityRole="button">
        <Text style={card.outlineText}>Ver todo o seu progresso</Text>
      </Pressable>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  numbers: { flexDirection: 'row', gap: 12 },
  number: { flex: 1, gap: 2 },
  label: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  value: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text },
  chart: { minHeight: 152 },
  empty: { height: 152, justifyContent: 'center', paddingHorizontal: 24 },
  center: { textAlign: 'center' },
}));
