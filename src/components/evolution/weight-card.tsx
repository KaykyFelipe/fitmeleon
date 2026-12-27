import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { useCard } from '@/components/profile/card';
import type { Remote } from '@/profile/data';
import type { Period } from '@/profile/panel';
import { MONTHS } from '@/profile/stats';
import { changeText, dateOf, toUnit, weightPoints, weightScale, weightText, type WeightLog, type WeightPoint } from '@/profile/weight';
import { fonts, themed, useTheme } from '@/theme';
import { relativeDay, shortDate } from '@/workouts/describe';
import { CardHead } from './card-head';
import { Measure } from './measure';
import { Spark } from './spark';

const RANGE = { '4s': 'nestas 4 semanas', '12s': 'nestas 12 semanas', '12m': 'nestes 12 meses' };

/** O ponto é um dia, uma semana ou um mês, conforme o período. Com mais de um registro nele, é a média. */
function pointName({ span, count }: WeightPoint, period: Period, now: Date): string {
  if (period.id === '4s') return relativeDay(span.from, now);
  const month = MONTHS[span.from.getMonth()].toLowerCase();
  if (period.id === '12s') return count > 1 ? `Média da semana de ${shortDate(span.from, now)}` : `Semana de ${shortDate(span.from, now)}`;
  return count > 1 ? `Média de ${month}` : `Em ${month}`;
}

function since({ span }: WeightPoint, period: Period, now: Date): string {
  if (period.id === '4s') return `desde ${shortDate(span.from, now)}`;
  return period.id === '12s' ? `desde a semana de ${shortDate(span.from, now)}` : `desde ${MONTHS[span.from.getMonth()].toLowerCase()}`;
}

function Line({ points, unit, period, now }: { points: WeightPoint[]; unit: WeightLog['unit']; period: Period; now: Date }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const last = points[points.length - 1];
  const scale = weightScale(points, unit);
  const change = changeText(last.weightKg, points[0].weightKg, unit);
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <Measure text={weightText(last.weightKg, unit)} unitSize={13} style={styles.value} />
        <Text style={styles.small}>{pointName(last, period, now)}</Text>
        <Text style={[styles.small, styles.change]}>{points.length < 2 ? 'Com mais um registro, a linha aparece aqui.' : `${change === 'igual' ? 'Igual' : change} ${since(points[0], period, now)}`}</Text>
      </View>
      {points.length > 1 && (
        <Spark values={points.map((p) => toUnit(p.weightKg, unit))} at={points.map((p) => p.pos)} range={[scale[0], scale[scale.length - 1]]} color={colors.text} width={140} height={66} area />
      )}
    </View>
  );
}

/** Peso no período escolhido. Sem cor de bom ou ruim: subir ou descer depende do objetivo de cada pessoa. */
export function WeightCard({ weights, period, now }: { weights: Remote<WeightLog | null>; period: Period; now: Date }) {
  const { colors } = useTheme();
  const card = useCard();
  const styles = useStyles();
  if (weights.status === 'loading') return null;
  const log = weights.status === 'ready' ? weights.value : null;
  const points = log ? weightPoints(log.entries, period) : [];
  const last = log?.entries.at(-1);
  return (
    <View style={[card.box, styles.box]}>
      <CardHead
        title="Peso"
        side={
          <View style={styles.private} accessible accessibilityLabel="Privado">
            <MaterialCommunityIcons name="lock-outline" size={16} color={colors.textSecondary} />
          </View>
        }
      />
      {weights.status === 'error' ? (
        <Text style={card.text}>Não deu para carregar seus registros. Confira a internet.</Text>
      ) : (
        <>
          {log && points.length > 0 ? (
            <Line points={points} unit={log.unit} period={period} now={now} />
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

const useStyles = themed(({ colors }) => ({
  box: { gap: 10, paddingVertical: 14 },
  private: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  value: { fontFamily: fonts.title, fontSize: 28, lineHeight: 34, letterSpacing: -0.6, color: colors.text },
  small: { fontFamily: fonts.bodyMedium, fontSize: 12.5, lineHeight: 17, color: colors.textSecondary },
  change: { color: colors.text },
  pressed: { opacity: 0.7 },
}));
