import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useFlow } from '@/components/neon';
import { Chip, ChipRow, TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { useCard } from '@/components/profile/card';
import { formatNumber } from '@/lib/format';
import { fonts, MIN_TOUCH, STAGGER, themed, useTheme } from '@/theme';
import { countSeries } from '@/workouts/combos';
import { count, kg, relativeDay, shortDate } from '@/workouts/describe';
import { bestPoint, bestSet, MAX_POINTS, METRICS, metricsOf, pointsOf, scaleOf, type Metric, type Point, type Session } from '@/workouts/progress';
import { ProgressChart } from './progress-chart';
import { Record } from './record';

const FIRST = 3;
const MORE = 5;

const amount = (metric: Metric, value: number) => `${formatNumber(value, 2)} ${METRICS[metric].unit}`;

/** De onde veio o número: a série, ou quantas séries o treino teve. */
function origin(metric: Metric, { session }: Point): string | null {
  const set = bestSet(metric, session);
  if (metric === 'load') return set && count(set.reps, 'repetição', 'repetições');
  if (metric === 'oneRm') return set && `${kg(set.weightKg)} × ${set.reps}`;
  return metric === 'reps' ? null : count(countSeries(session.sets), 'série', 'séries');
}

function change(metric: Metric, points: Point[], now: Date): string {
  if (points.length < 2) return 'Com mais um treino, a linha aparece aqui.';
  const diff = Math.round((points[points.length - 1].value - points[0].value) * 100) / 100;
  const since = `desde ${shortDate(points[0].session.at, now)}`;
  return diff === 0 ? `Igual ${since}` : `${diff > 0 ? '+' : '−'}${amount(metric, Math.abs(diff))} ${since}`;
}

/** Barra do tamanho da série, comparada com a maior da lista. */
function SetBar({ share, color, delay }: { share: number; color: string; delay: number }) {
  const styles = useStyles();
  const flow = useFlow(share, delay);
  const fill = useAnimatedStyle(() => ({ width: `${flow.get() * 100}%` }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, fill]} />
    </View>
  );
}

function History({ sessions, color, now }: { sessions: Session[]; color: string; now: Date }) {
  const { colors } = useTheme();
  const card = useCard();
  const styles = useStyles();
  const [shown, setShown] = useState(FIRST);
  const list = [...sessions].reverse().slice(0, shown);
  const size = (s: Session['sets'][number]) => s.reps * (s.weightKg || 1);
  const biggest = Math.max(1, ...list.flatMap((s) => s.sets.map(size)));
  return (
    <View style={card.box}>
      <Text style={card.title} accessibilityRole="header">
        Últimos treinos
      </Text>
      {list.map((session) => (
        <View key={session.id} style={styles.session}>
          <Pressable
            style={({ pressed }) => [styles.day, pressed && styles.pressed]}
            onPress={() => router.push({ pathname: '/atividade/[id]', params: { id: session.id } })}
            accessibilityRole="button"
            accessibilityLabel={`${relativeDay(session.at, now)}: abrir o treino`}>
            <Text style={[card.text, styles.flex]}>{relativeDay(session.at, now)}</Text>
            {session.sets.some((s) => s.record) && <Record color={colors.text} />}
            <MaterialCommunityIcons name="chevron-right" size={18} color={colors.textSecondary} />
          </Pressable>
          {session.sets.map((s, i) => (
            <View key={i} style={styles.set}>
              {s.drop && <MaterialCommunityIcons name="arrow-down-bold" size={16} color={colors.textSecondary} accessibilityLabel="Drop-set" />}
              <Text style={[styles.setText, s.drop && styles.dropText]}>{s.weightKg > 0 ? `${kg(s.weightKg)} × ${s.reps}` : count(s.reps, 'repetição', 'repetições')}</Text>
              <SetBar share={size(s) / biggest} color={color} delay={i * STAGGER} />
              <View style={styles.mark}>{s.record && <MaterialCommunityIcons name="trophy" size={16} color={colors.text} accessibilityLabel="Recorde" />}</View>
            </View>
          ))}
        </View>
      ))}
      {sessions.length > shown && <TextButton label="Ver treinos mais antigos" onPress={() => setShown(shown + MORE)} />}
    </View>
  );
}

/** Gráfico, melhores números e últimos treinos de um exercício. */
export function ExerciseProgress({ sessions, color, now }: { sessions: Session[]; color: string; now: Date }) {
  const { colors } = useTheme();
  const card = useCard();
  const styles = useStyles();
  const metrics = metricsOf(sessions);
  const [chosen, setChosen] = useState<Metric>(metrics[0]);
  const [picked, setPicked] = useState<number | null>(null);
  // Se um treino for apagado em outra tela, a medida ou o ponto escolhido podem deixar de existir.
  const metric = metrics.includes(chosen) ? chosen : metrics[0];
  if (!metric) return null;
  const points = pointsOf(metric, sessions).slice(-MAX_POINTS);
  const selected = picked !== null && picked < points.length ? picked : points.length - 1;
  const point = points[selected];
  const from = origin(metric, point);
  const line = (p: Point) => [relativeDay(p.session.at, now), origin(metric, p)].filter(Boolean).join(' · ');

  return (
    <>
      <View style={card.box}>
        <Text style={card.title} accessibilityRole="header">
          Sua evolução
        </Text>
        {metrics.length > 1 && (
          <View accessibilityRole="radiogroup">
            <ChipRow>
              {metrics.map((m) => (
                <Chip
                  key={m}
                  single
                  label={METRICS[m].label}
                  selected={m === metric}
                  color={color}
                  onPress={() => {
                    setChosen(m);
                    setPicked(null);
                  }}
                />
              ))}
            </ChipRow>
          </View>
        )}
        <View aria-live="polite">
          <View style={styles.big}>
            <Text style={styles.value}>{amount(metric, point.value)}</Text>
            {point.record && <Record color={colors.text} />}
          </View>
          <Text style={card.text}>{from ? line(point) : relativeDay(point.session.at, now)}</Text>
        </View>
        <ProgressChart
          key={metric}
          points={points.map((p) => ({ id: p.session.id, at: p.session.at, value: p.value, record: p.record }))}
          color={color}
          // Repetição não se divide: a escala só usa números inteiros.
          lines={scaleOf(points.map((p) => p.value), METRICS[metric].unit === 'rep.')}
          now={now}
          selected={selected}
          onSelect={setPicked}
          describe={(p, i) => `${line(points[i])}: ${amount(metric, p.value)}${p.record ? ', recorde' : ''}`}
        />
        <Text style={styles.change}>{change(metric, points, now)}</Text>
        {points.some((p) => p.record) && (
          <View style={styles.legend}>
            <View style={[styles.legendDot, { borderColor: color }]} />
            <Text style={card.text}>Recorde: passou de tudo o que você já tinha feito.</Text>
          </View>
        )}
        {metric === 'oneRm' && (
          <Text style={card.text}>1RM é a carga que você levantaria uma vez só. Aqui é uma conta sobre as suas séries, não um teste: não tente essa carga sem ajuda.</Text>
        )}
      </View>

      <View style={card.box}>
        <Text style={card.title} accessibilityRole="header">
          Seus melhores
        </Text>
        {metrics.map((m) => {
          const best = bestPoint(pointsOf(m, sessions));
          return (
            best && (
              <View key={m} style={styles.best}>
                <View style={styles.flex}>
                  <Text style={styles.bestLabel}>{METRICS[m].best}</Text>
                  <Text style={card.text}>{[relativeDay(best.session.at, now), origin(m, best)].filter(Boolean).join(' · ')}</Text>
                </View>
                <Text style={styles.bestValue}>{amount(m, best.value)}</Text>
              </View>
            )
          );
        })}
      </View>

      <History sessions={sessions} color={color} now={now} />
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  pressed: { opacity: 0.7 },
  big: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  value: { fontFamily: fonts.title, fontSize: 34, lineHeight: 42, color: colors.text },
  change: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 21, color: colors.text },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, backgroundColor: colors.text },
  best: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bestLabel: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text },
  bestValue: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text },
  session: { gap: 4 },
  day: { minHeight: MIN_TOUCH, flexDirection: 'row', alignItems: 'center', gap: 8 },
  set: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 10 },
  setText: { minWidth: 92, fontFamily: fonts.titleMedium, fontSize: 14, color: colors.text },
  /** Com a seta, as barras continuam começando no mesmo lugar. */
  dropText: { minWidth: 66 },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.divider, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5 },
  /** Espaço fixo, para as barras terem sempre a mesma régua. */
  mark: { width: 16 },
}));
