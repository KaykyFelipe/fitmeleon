import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Chip, ChipRow } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { modalityLabel } from '@/components/profile/modality-picker';
import { WhenSeen } from '@/components/profile/seen';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { barsOf, usedIn, type Bar, type Period } from '@/profile/panel';
import { addDays, MONTHS } from '@/profile/stats';
import type { Activity } from '@/profile/types';
import { colors, fonts, MODALITIES, type WorkoutModality } from '@/theme';
import { shortDate } from '@/workouts/describe';
import { BarsChart } from './bars-chart';

/** Sem o ano: as barras são todas do período escolhido. */
const day = (d: Date) => shortDate(d, d);

/** "7 a 13 dez", "30 nov a 6 dez" ou "Dezembro de 2026". */
function spanName({ from, to }: Bar, monthly: boolean): string {
  if (monthly) return `${MONTHS[from.getMonth()]} de ${from.getFullYear()}`;
  const last = addDays(to, -1);
  return `${from.getMonth() === last.getMonth() ? from.getDate() : day(from)} a ${day(last)}`;
}

/** Com quatro barras cabe o dia; com doze semanas, só o mês em que cada uma começa; com doze meses, só a letra. */
function labelsOf(period: Period): string[] {
  const month = (d: Date) => MONTHS[d.getMonth()].slice(0, 3).toLowerCase();
  if (period.id === '4s') return period.bars.map((b) => day(b.from));
  if (period.id === '12m') return period.bars.map((b) => MONTHS[b.from.getMonth()][0]);
  return period.bars.map(({ from }, i) => {
    const next = period.bars[i + 1];
    // Um mês que só aparece na primeira semana ficaria em cima do seguinte.
    if (i === 0) return next && next.from.getMonth() !== from.getMonth() ? '' : month(from);
    return period.bars[i - 1].from.getMonth() === from.getMonth() ? '' : month(from);
  });
}

/** Quanto a pessoa treinou, por semana ou por mês. Com uma modalidade escolhida, a medida é a dela. */
export function TimeCard({ activities, period }: { activities: Activity[]; period: Period }) {
  const [chosen, setChosen] = useState<WorkoutModality | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const used = usedIn(activities, period);
  const modality = chosen && used.includes(chosen) ? chosen : null;
  const data = barsOf(activities, period, modality);
  const monthly = period.id === '12m';
  const bar = selected === null ? null : data.bars[selected];
  const parts = (b: Bar) => (modality || b.parts.length < 2 ? b.parts.map((p) => modalityLabel(p.modality)) : b.parts.map((p) => `${modalityLabel(p.modality)} ${data.format(p.value)}`)).join(' · ');
  const pick = (m: WorkoutModality | null) => {
    setChosen(m);
    setSelected(null);
  };

  return (
    <View style={card.box}>
      <Text style={card.title} accessibilityRole="header">
        Quanto você treinou
      </Text>
      {used.length > 1 && (
        <View accessibilityRole="radiogroup">
          <ChipRow>
            <Chip single label="Tudo" selected={modality === null} color={colors.text} onPress={() => pick(null)} />
            {used.map((m) => (
              <Chip key={m} single label={modalityLabel(m)} icon={MODALITY_ICON[m]} selected={m === modality} color={MODALITIES[m].color} onPress={() => pick(m)} />
            ))}
          </ChipRow>
        </View>
      )}
      <View aria-live="polite" style={styles.readout}>
        <Text style={styles.value}>{data.format(bar ? bar.value : data.total)}</Text>
        <Text style={card.text}>{bar ? spanName(bar, monthly) : `Média de ${data.format(data.perWeek)} por semana`}</Text>
        <Text style={card.text}>{bar ? parts(bar) || 'Sem treino' : 'Toque em uma barra para ver os números dela.'}</Text>
      </View>
      <WhenSeen>
        {(seen) => (
          <BarsChart
            key={modality ?? 'tudo'}
            data={data}
            labels={labelsOf(period)}
            play={seen}
            selected={selected}
            onSelect={setSelected}
            describe={(b) => `${spanName(b, monthly)}: ${b.value > 0 ? `${data.format(b.value)}. ${parts(b)}` : 'sem treino'}`}
          />
        )}
      </WhenSeen>
    </View>
  );
}

const styles = StyleSheet.create({
  readout: { gap: 1 },
  value: { fontFamily: fonts.title, fontSize: 34, lineHeight: 42, color: colors.text },
});
