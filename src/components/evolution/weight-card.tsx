import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { card } from '@/components/profile/card';
import { WhenSeen } from '@/components/profile/seen';
import { ProgressChart, PROGRESS_HEIGHT } from '@/components/workouts/progress/progress-chart';
import type { Remote } from '@/profile/data';
import type { Period } from '@/profile/panel';
import { MONTHS } from '@/profile/stats';
import { changeText, dateOf, toUnit, weightPoints, weightScale, weightText, type WeightLog, type WeightPoint } from '@/profile/weight';
import { colors, fonts } from '@/theme';
import { relativeDay, shortDate } from '@/workouts/describe';

const RANGE = { '4s': 'nestas 4 semanas', '12s': 'nestas 12 semanas', '12m': 'nestes 12 meses' };

/** O ponto é um dia, uma semana ou um mês, conforme o período. */
function pointName({ span }: WeightPoint, period: Period, now: Date): string {
  if (period.id === '4s') return relativeDay(span.from, now);
  return period.id === '12s' ? `Semana de ${shortDate(span.from, now)}` : `${MONTHS[span.from.getMonth()]} de ${span.from.getFullYear()}`;
}

function since({ span }: WeightPoint, period: Period, now: Date): string {
  if (period.id === '4s') return `desde ${shortDate(span.from, now)}`;
  return period.id === '12s' ? `desde a semana de ${shortDate(span.from, now)}` : `desde ${MONTHS[span.from.getMonth()].toLowerCase()}`;
}

function Chart({ points, unit, period, now }: { points: WeightPoint[]; unit: WeightLog['unit']; period: Period; now: Date }) {
  const [picked, setPicked] = useState<number | null>(null);
  // Um registro apagado em outra tela pode tirar o ponto escolhido.
  const selected = picked !== null && picked < points.length ? picked : points.length - 1;
  const point = points[selected];
  const name = (p: WeightPoint) => `${pointName(p, period, now)}${p.count > 1 ? `, média de ${p.count} registros` : ''}`;
  const change = changeText(points[points.length - 1].weightKg, points[0].weightKg, unit);
  return (
    <>
      <View aria-live="polite">
        <Text style={styles.value}>{weightText(point.weightKg, unit)}</Text>
        <Text style={card.text}>{name(point)}</Text>
      </View>
      <WhenSeen style={styles.chart}>
        {(seen) =>
          seen && (
            <ProgressChart
              points={points.map((p) => ({ id: String(p.span.from.getTime()), at: p.span.from, value: toUnit(p.weightKg, unit), pos: p.pos }))}
              color={colors.text}
              lines={weightScale(points, unit)}
              now={now}
              edgeName={period.id === '12m' ? (at) => MONTHS[at.getMonth()] : undefined}
              selected={selected}
              onSelect={setPicked}
              describe={(_, i) => `${name(points[i])}: ${weightText(points[i].weightKg, unit)}`}
            />
          )
        }
      </WhenSeen>
      <Text style={styles.change}>
        {points.length < 2 ? 'Com mais um registro, a linha aparece aqui.' : `${change === 'igual' ? 'Igual' : change} ${since(points[0], period, now)}`}
      </Text>
    </>
  );
}

/** Peso no período escolhido. Sem cor de bom ou ruim: subir ou descer depende do objetivo de cada pessoa. */
export function WeightCard({ weights, period, now }: { weights: Remote<WeightLog | null>; period: Period; now: Date }) {
  if (weights.status === 'loading') return null;
  const log = weights.status === 'ready' ? weights.value : null;
  const points = log ? weightPoints(log.entries, period) : [];
  const last = log?.entries.at(-1);
  return (
    <View style={card.box}>
      <View style={styles.head}>
        <Text style={card.title} accessibilityRole="header">
          Peso
        </Text>
        <View style={styles.private}>
          <MaterialCommunityIcons name="lock-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.small}>Só você vê</Text>
        </View>
      </View>
      {weights.status === 'error' ? (
        <Text style={card.text}>Não deu para carregar seus registros. Confira a internet.</Text>
      ) : (
        <>
          {log && points.length > 0 ? (
            <Chart points={points} unit={log.unit} period={period} now={now} />
          ) : (
            <Text style={card.text}>
              {log && last
                ? `Nenhum registro ${RANGE[period.id]}. O último foi ${weightText(last.weightKg, log.unit)}, em ${shortDate(dateOf(last.day), now)}.`
                : 'Anote seu peso quando quiser e acompanhe a linha por aqui.'}
            </Text>
          )}
          <Pressable style={({ pressed }) => [card.outline, pressed && styles.pressed]} onPress={() => router.push('/peso')} accessibilityRole="button">
            <Text style={card.outlineText}>Registrar peso</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  private: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  value: { fontFamily: fonts.title, fontSize: 34, lineHeight: 42, color: colors.text },
  chart: { minHeight: PROGRESS_HEIGHT },
  change: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.text },
  pressed: { opacity: 0.7 },
});
