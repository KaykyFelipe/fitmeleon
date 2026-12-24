import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInUp, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Empty, Folder } from '@/components/neon';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { Light } from '@/components/training/light';
import { LoadBars } from '@/components/training/load-bars';
import { Thumb } from '@/components/workouts/exercise-picker';
import { useMoveClock } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import type { Activity } from '@/profile/types';
import { fonts, STAGGER, themed, useTheme } from '@/theme';
import { kg, shortDate } from '@/workouts/describe';
import { openExercise } from '@/workouts/open-exercise';
import { useMyPlans } from '@/workouts/plan-store';
import type { Plan } from '@/workouts/plans';
import { planProgress } from '@/workouts/progress';

const HEIGHT = 344;
/** O gráfico apagado: uma linha que sobe. */
const CLIMB = 'M4 54C20 50 26 40 40 42S62 30 74 30S98 12 116 6';

const amount = (n: number, unit: 'kg' | 'rep.') => (unit === 'kg' ? kg(n) : `${n} rep.`);
/** "+5 kg", "−2 kg", "igual" */
const changed = (diff: number, text: string) => (diff === 0 ? 'igual' : `${diff > 0 ? '+' : '−'}${text}`);

function Ready({ plan, history }: { plan: Plan; history: Activity[] }) {
  const { lift, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const clock = useMoveClock();
  const width = Math.min(useWindowDimensions().width, 560) - 32;
  const [now] = useState(() => new Date());
  const { color } = modalities[plan.modality];
  const { workouts, unit, change, exercises } = planProgress(plan, history);
  // Em toneladas os números cabem dentro das barras.
  const tons = unit === 'kg' && Math.max(0, ...workouts.map((w) => w.value)) >= 1000;
  const measure = unit === 'rep.' ? 'Repetições' : tons ? 'Carga em toneladas' : 'Carga em kg';
  const span = workouts.length > 1 ? `últimos ${workouts.length} treinos` : 'primeiro treino';

  return (
    <View style={styles.screen}>
      <Light color={color} />
      <ScreenHeader title="Evolução" fallback="/treinos" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {workouts.length === 0 ? (
          <View style={card.box}>
            <Empty path={CLIMB} box={[0, 0, 120, 60]} title={plan.name} text="Faça um treino com esta ficha para acender o gráfico dela." />
          </View>
        ) : (
          <>
            <View>
              <Folder name={plan.name} meta={`${measure}, ${span}`} modality={plan.modality} width={width} height={HEIGHT} />
              <View style={styles.chart}>
                <Animated.Text
                  entering={reduce ? undefined : ZoomIn.duration(260).delay(260 + workouts.length * 70)}
                  style={[styles.change, change === null && styles.wait]}
                  maxFontSizeMultiplier={1.1}
                  accessibilityLabel={change === null ? undefined : `${changed(change, `${Math.abs(change)}%`)} do primeiro ao último destes treinos`}>
                  {change === null ? 'Falta um treino para comparar' : changed(change, `${Math.abs(change)}%`)}
                </Animated.Text>
                <LoadBars
                  bars={workouts.map((w) => ({
                    id: w.id,
                    value: w.value,
                    text: tons ? (w.value / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : w.value.toLocaleString('pt-BR'),
                    day: `${w.at.getDate()}/${w.at.getMonth() + 1}`,
                    spoken: `${shortDate(w.at, now)}, ${amount(w.value, unit)}`,
                  }))}
                  height={160}
                  color={color}
                  onOpen={(id) => router.push({ pathname: '/atividade/[id]', params: { id } })}
                />
              </View>
            </View>

            {exercises.length > 0 && (
              <Text style={styles.section} accessibilityRole="header">
                {exercises.some((e) => e.unit === 'kg') ? 'Carga por exercício' : 'Repetições por exercício'}
              </Text>
            )}
            {exercises.map((e, i) => {
              const diff = e.from === null ? 0 : e.to - e.from;
              return (
                <Animated.View key={e.name} entering={reduce ? undefined : FadeInUp.duration(280).delay(420 + Math.min(i, 6) * STAGGER)}>
                  <Tap style={styles.row} onPress={() => openExercise(e.name)}>
                    <Thumb name={e.name} color={color} clock={clock} />
                    <View style={styles.flex}>
                      <Text style={styles.name} numberOfLines={2}>
                        {e.name}
                      </Text>
                      <Text style={card.text}>
                        {e.from === null ? 'Feito em um destes treinos' : diff === 0 ? amount(e.to, e.unit) : `${e.from.toLocaleString('pt-BR')} para ${amount(e.to, e.unit)}`}
                      </Text>
                    </View>
                    <Text style={[styles.gain, diff > 0 && { color: lift(color, 0.45) }]} maxFontSizeMultiplier={1.2}>
                      {e.from === null ? amount(e.to, e.unit) : changed(diff, amount(Math.abs(diff), e.unit))}
                    </Text>
                  </Tap>
                </Animated.View>
              );
            })}
            <Text style={card.text}>
              {unit === 'kg'
                ? 'A carga soma peso × repetições de todas as séries. Mudar os exercícios da ficha também muda esse número.'
                : 'Nenhum destes treinos teve carga, então conta o total de repetições. Mudar os exercícios da ficha também muda esse número.'}{' '}
              Para chegar aqui mais rápido, segure a pasta na aba Treinos.
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

/** A pasta de uma ficha de musculação por dentro dos números: a carga dos últimos treinos e a de cada exercício. */
export default function EvolucaoFichaScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const plans = useMyPlans(user?.uid);
  const activities = useMyActivities(user?.uid);
  const plan = plans.status === 'ready' ? plans.value.find((p) => p.id === id && p.modality === 'gym') : undefined;
  if (plan && activities.status === 'ready') return <Ready plan={plan} history={activities.value} />;
  const failed = plans.status === 'error' || activities.status === 'error';
  const missing = plans.status === 'ready' && !plan;
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Evolução" fallback="/treinos" />
      {failed || missing ? (
        <Text style={[card.text, styles.notice]}>{failed ? 'Não deu para carregar a evolução. Confira a internet e tente de novo.' : 'Esta ficha não existe mais.'}</Text>
      ) : (
        <ActivityIndicator style={styles.loading} color={colors.action} />
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 120 },
  notice: { padding: 24, textAlign: 'center' },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 6, gap: 10 },
  chart: { position: 'absolute', left: 16, right: 16, bottom: 12 },
  change: { fontFamily: fonts.title, fontSize: 44, lineHeight: 54, letterSpacing: -1, color: colors.onColor },
  wait: { fontSize: 17, lineHeight: 34, letterSpacing: 0 },
  section: { marginTop: 10, fontFamily: fonts.titleMedium, fontSize: 17, lineHeight: 24, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, borderWidth: 1, borderColor: colors.panelLine, backgroundColor: colors.panel, padding: 8, paddingRight: 16 },
  flex: { flex: 1 },
  name: { fontFamily: fonts.titleMedium, fontSize: 16, lineHeight: 21, color: colors.text },
  gain: { fontFamily: fonts.title, fontSize: 18, color: colors.textSecondary },
}));
