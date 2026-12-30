import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { CountUp } from '@/components/count-up';
import { useCard } from '@/components/profile/card';
import { modalityLabel } from '@/components/profile/modality-picker';
import { Tap } from '@/components/tap';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { useReduceMotion } from '@/lib/motion';
import { barsOf, changeOf, daysIn, PERIODS, usedIn, type Bar, type Period } from '@/profile/panel';
import { addDays, MONTHS } from '@/profile/stats';
import type { Activity } from '@/profile/types';
import { fonts, themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import { count, shortDate } from '@/workouts/describe';
import { SPORTS } from '@/workouts/sports';
import { BarsChart } from './bars-chart';
import { ChangeChip } from './change-chip';
import { Measure } from './measure';
import { SportCard } from './sport-card';

const LABEL: Record<WorkoutModality, string> = { gym: 'Carga levantada', run: 'Distância', crossfit: 'WODs feitos', home: 'Tempo de treino em casa', sport: 'Tempo de esporte' };

/** Sem o ano: as colunas são todas do período escolhido. */
const day = (d: Date) => shortDate(d, d);
const month = (d: Date) => MONTHS[d.getMonth()].slice(0, 3).toLowerCase();

/** "Semana de 7 a 13 dez", "Semana de 30 nov a 6 dez" ou "Dezembro de 2026". */
function spanName({ from, to }: Bar, monthly: boolean): string {
  if (monthly) return `${MONTHS[from.getMonth()]} de ${from.getFullYear()}`;
  const last = addDays(to, -1);
  return `Semana de ${from.getMonth() === last.getMonth() ? from.getDate() : day(from)} a ${day(last)}`;
}

/** O alto do painel: o número do período, as 12 colunas e um cartão por esporte. Use `key` com o período para tudo crescer de novo. */
export function Overview({ activities, period }: { activities: Activity[]; period: Period }) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const reduce = useReduceMotion();
  const [sport, setSport] = useState<WorkoutModality | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  /** O número só sobe contando na abertura. */
  const [touched, setTouched] = useState(false);

  const cards = SPORTS.map((modality) => ({ modality, data: barsOf(activities, period, modality) })).filter(({ data }) => data.total > 0 || (data.before ?? 0) > 0);
  const chosen = cards.find((c) => c.modality === sport);
  const data = chosen?.data ?? barsOf(activities, period, null);
  const modality = chosen?.modality ?? null;
  const change = changeOf(data, modality);
  const bar = picked === null ? null : data.bars[picked];
  const days = daysIn(activities, period);
  const { versus, history } = PERIODS.find((p) => p.value === period.id) ?? PERIODS[0];
  const monthly = period.id === '12m';
  const used = usedIn(activities, { from: period.columns[0].from, to: period.to });

  const label = bar ? spanName(bar, monthly) : modality ? LABEL[modality] : days > 0 ? `Tempo de treino em ${count(days, 'dia', 'dias')}` : 'Tempo de treino';
  const value = data.format(bar ? bar.value : data.total);
  const pick = (index: number | null) => {
    setTouched(true);
    setPicked(index);
  };
  const choose = (next: WorkoutModality | null) => {
    pick(null);
    setSport(next === sport ? null : next);
  };

  return (
    <View>
      <View accessible aria-live="polite" accessibilityLabel={`${label}: ${value}${change && !bar ? `. ${change.text} ${versus}` : ''}`}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.hero}>
          {touched || modality ? (
            <Measure text={value} unitSize={20} style={[styles.value, value.length > 7 && styles.long]} />
          ) : (
            // Conta em minutos: em horas, o número inteiro pularia de uma em uma.
            <CountUp to={Math.round(data.total * 60)} format={(n) => data.format(n / 60)} style={styles.value} />
          )}
          {!bar && data.total + (data.before ?? 0) > 0 && (
            <Animated.View key={modality} entering={reduce ? undefined : FadeIn.duration(TIME.swap).delay(touched ? 0 : TIME.count)} style={styles.side}>
              {change && <ChangeChip change={change} />}
              <Text style={styles.small}>{change ? versus : `média de ${data.format(data.perWeek)} por semana`}</Text>
            </Animated.View>
          )}
        </View>
      </View>

      <View style={styles.chart}>
        <BarsChart
          key={modality}
          data={data}
          label={({ from }) => (monthly ? month(from) : day(from))}
          selected={picked}
          onSelect={pick}
          describe={(b) =>
            `${spanName(b, monthly)}: ${b.value > 0 ? [data.format(b.value), ...(b.parts.length > 1 ? b.parts.map((p) => `${modalityLabel(p.modality)} ${data.format(p.value)}`) : [])].join(', ') : 'sem treino'}`
          }
        />
      </View>

      {/* Com um esporte só, o cartão dele já diz de quem é a cor. */}
      {(used.length > 1 || modality) && (
        <View style={styles.legend}>
          {/* Com uma coluna escolhida, a legenda troca o nome pelo tempo de cada esporte nela. */}
          {used
            .filter((m) => modality === null || m === modality)
            .map((m) => {
              const part = bar?.parts.find((p) => p.modality === m);
              return (
                <View key={m} style={[styles.key, bar && !part && styles.off]}>
                  <MaterialCommunityIcons name={MODALITY_ICON[m]} size={14} color={modalities[m].color} />
                  <Text style={styles.keyText}>{bar && modality === null ? (part ? data.format(part.value) : '0') : modalityLabel(m)}</Text>
                </View>
              );
            })}
          {modality && (
            <Tap style={styles.all} hitSlop={10} onPress={() => choose(null)}>
              <Text style={styles.allText}>{used.length > 1 ? 'Ver todos' : 'Ver tempo'}</Text>
            </Tap>
          )}
        </View>
      )}

      {cards.length > 0 && (
        <View style={styles.cards}>
          {cards.map((c) => (
            <View key={c.modality} style={styles.cell}>
              <SportCard {...c} selected={c.modality === modality} onPress={() => choose(c.modality)} />
            </View>
          ))}
        </View>
      )}
      {cards.length > 0 && data.before === null && <Text style={[card.text, styles.note]}>A comparação com o período anterior aparece quando você tiver {history} de treino no app.</Text>}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  label: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  /** Cabe o número com e sem unidade: trocar de esporte não empurra o gráfico. */
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 70 },
  value: { flexShrink: 1, fontFamily: fonts.title, fontSize: 54, lineHeight: 60, letterSpacing: -1.5, color: colors.text },
  /** "39.600 kg", ao lado da mudança, em um celular estreito. */
  long: { fontSize: 40 },
  side: { flexShrink: 1, minWidth: 96, gap: 3 },
  small: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
  chart: { marginTop: 6 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 6, minHeight: 24, marginTop: 6 },
  key: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  off: { opacity: 0.45 },
  keyText: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 16, color: colors.text },
  all: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: colors.veil },
  allText: { fontFamily: fonts.bodySemiBold, fontSize: 12, lineHeight: 16, color: colors.text },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  /** Dois por linha; o que sobra sozinho ocupa a linha toda. */
  cell: { flexGrow: 1, flexBasis: '46%' },
  note: { marginTop: 10, marginHorizontal: 4 },
}));
