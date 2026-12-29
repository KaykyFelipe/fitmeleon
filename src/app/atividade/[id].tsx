import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ShareUp } from '@/components/feed/icons';
import { TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { activityLabel, ModalityIcon } from '@/components/workouts/activity-row';
import { Record } from '@/components/workouts/progress/record';
import { RouteCard } from '@/components/map/route-explorer';
import { Tap } from '@/components/tap';
import { SplitsCard } from '@/components/workouts/run/splits-card';
import { postAction, postWorkout } from '@/feed/open-post';
import { useAuth } from '@/lib/auth';
import { formatNumber } from '@/lib/format';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { formatHours, MONTHS } from '@/profile/stats';
import type { Activity, WorkoutSet } from '@/profile/types';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { cardioLine, cardioSeconds, partsOf } from '@/workouts/cardio';
import { countSeries, seriesAt } from '@/workouts/combos';
import { comboText, kg, rate, volumeKg } from '@/workouts/describe';
import { openExercise } from '@/workouts/open-exercise';
import { useRoute } from '@/workouts/route';
import { exerciseId } from '@/workouts/progress';
import { recordsOf } from '@/workouts/records';
import { isRide, kindOf } from '@/workouts/run-kinds';
import { deleteWorkout } from '@/workouts/save';
import { kcalText, useBurned } from '@/workouts/use-burned';
import { EFFORTS, mainNumber, setsOf, sportLines, toneOf } from '@/workouts/more-sports';

function numbers(a: Activity): { label: string; value: string }[] {
  const list = [{ label: 'Tempo', value: formatHours(a.durationS) }];
  if (a.run) {
    list.unshift({ label: 'Distância', value: `${formatNumber(a.run.distanceM / 1000, 1)} km` });
    if (a.run.distanceM > 0 && a.durationS > 0) list.push({ label: isRide(a) ? 'Velocidade' : 'Ritmo', value: rate(a) });
    if (a.run.elevationM !== null) list.push({ label: 'Elevação', value: `${formatNumber(Math.round(a.run.elevationM))} m` });
    if (typeof a.run.altitudeM === 'number') list.push({ label: 'Elevação média', value: `${formatNumber(Math.round(a.run.altitudeM))} m` });
  }
  if (a.modality === 'gym' && (a.sets.length > 0 || !a.cardio)) list.push({ label: 'Volume', value: kg(Math.round(volumeKg(a))) }, { label: 'Séries', value: String(countSeries(a.sets)) });
  const cardio = cardioSeconds(a);
  if (cardio > 0) list.push({ label: 'Cardio', value: formatHours(cardio) });
  if (a.wod) {
    if (a.wod.result) list.unshift({ label: 'Resultado', value: a.wod.result });
    list.push({ label: a.wod.format, value: a.wod.rx ? 'RX' : 'Adaptado' });
  }
  if (a.rounds) list.push({ label: 'Rounds', value: String(a.rounds) });
  if (a.sport) {
    const lines = sportLines(a.sport, a.durationS).map(([label, value]) => ({ label, value }));
    const first = setsOf(a.sport.nums).length || (mainNumber(a.sport) ? 1 : 0);
    // O resultado, que no tênis são os sets, vem antes do tempo; as escolhas, depois.
    list.unshift(...lines.slice(0, first));
    list.push(...lines.slice(first));
    if (a.sport.effort !== null) list.push({ label: 'Como foi', value: EFFORTS[a.sport.effort] });
  }
  return list;
}

export default function AtividadeScreen() {
  const theme = useTheme();
  const { colors, lift } = theme;
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const demo = useDemo();
  const activities = useMyActivities(user?.uid);
  const [step, setStep] = useState<'idle' | 'confirm' | 'deleting' | 'error'>('idle');

  const activity = activities.status === 'ready' ? activities.value.find((a) => a.id === id) : undefined;
  const route = useRoute(user?.uid, activity);
  const calories = useBurned(user?.uid, activity);
  const records = useMemo(() => (activity && activities.status === 'ready' ? recordsOf(activity, activities.value) : []), [activities, activity]);

  if (!activity) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Atividade" />
        {activities.status === 'loading' || step === 'deleting' ? (
          <ActivityIndicator style={styles.loading} color={colors.action} />
        ) : (
          <Text style={[card.text, styles.missing]}>
            {activities.status === 'error' ? 'Não deu para carregar. Confira a internet.' : 'Esta atividade não existe mais.'}
          </Text>
        )}
      </View>
    );
  }

  const color = toneOf(activity, theme);
  const light = lift(color, 0.25);
  const posting = postAction(activity);
  const exercises = partsOf(activity);
  const d = activity.startAt;
  const all = [...numbers(activity), ...(calories && calories !== 'weight' ? [{ label: 'Calorias', value: `${kcalText(calories)} kcal` }] : [])];
  /** A série que passou de todas em repetições ganha o troféu uma vez só. */
  const longest = (g: { name: string; sets: WorkoutSet[] }) => {
    const best = records.find((r) => r.kind === 'reps' && exerciseId(r.exercise) === exerciseId(g.name));
    return best ? g.sets.findIndex((s) => s.weightKg === best.weightKg && s.reps === best.reps) : -1;
  };

  const remove = async () => {
    if (!user) return;
    setStep('deleting');
    try {
      await deleteWorkout(user.uid, activity.id);
      if (router.canGoBack()) router.back();
      else router.replace('/perfil');
    } catch {
      setStep('error');
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title={activityLabel(activity)} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.top}>
          <ModalityIcon modality={activity.modality} kind={activity.run?.kind} sport={activity.sport} size={60} />
          <View style={styles.flex}>
            <Text style={styles.title} accessibilityRole="header">
              {activity.title || activityLabel(activity)}
            </Text>
            <Text style={card.text}>
              {d.getDate()} de {MONTHS[d.getMonth()].toLowerCase()} de {d.getFullYear()}
            </Text>
          </View>
        </View>

        {route.length > 0 && (
          <View style={styles.route}>
            <RouteCard segments={route} color={color} title={activity.title || activityLabel(activity)} numbers={all} />
          </View>
        )}

        <View style={[card.box, styles.numbers]}>
          {all.map((n) => (
            <View key={n.label} style={styles.number}>
              <Text style={styles.label}>{n.label}</Text>
              <Text style={styles.value}>{n.value}</Text>
            </View>
          ))}
          {calories === 'weight' && (
            <Pressable style={({ pressed }) => [styles.number, pressed && styles.pressed]} hitSlop={8} onPress={() => router.push('/peso')} accessibilityRole="button" accessibilityLabel="Informar o peso para calcular as calorias">
              <Text style={styles.label}>Calorias</Text>
              <Text style={[styles.ask, { color: lift(color, 0.25) }]}>Informar peso</Text>
            </Pressable>
          )}
          {activity.wod?.record && <Record color={color} />}
        </View>

        <View style={styles.outside}>
          <View style={styles.half}>
            <Tap style={[styles.out, { borderColor: color }]} onPress={() => postWorkout(activity)}>
              <MaterialCommunityIcons name={posting.icon} size={20} color={light} />
              <Text style={styles.outText}>{posting.label}</Text>
            </Tap>
          </View>
          <View style={styles.half}>
            <Tap style={[styles.out, { borderColor: color }]} onPress={() => router.push(`/compartilhar/${activity.id}`)}>
              <ShareUp size={20} color={light} />
              <Text style={styles.outText}>Compartilhar</Text>
            </Tap>
          </View>
        </View>

        {activity.run?.splits && <SplitsCard kind={kindOf(activity)} splits={activity.run.splits} color={color} />}

        {exercises.map((g, i) => (
          <View key={i} style={card.box}>
            <Pressable
              style={({ pressed }) => [styles.link, pressed && styles.pressed]}
              onPress={() => openExercise(g.name)}
              accessibilityRole="button"
              accessibilityLabel={g.cardio ? `${g.name}: ${cardioLine(g.cardio)}` : `${g.name}: ver evolução`}>
              <Text style={[styles.exercise, styles.flex]}>{g.name}</Text>
              {g.cardio && <Text style={[styles.exercise, { color: light }]}>{cardioLine(g.cardio)}</Text>}
              <MaterialCommunityIcons name="chart-line" size={20} color={colors.textSecondary} />
            </Pressable>
            {comboText(exercises, i) && (
              <View style={styles.combo}>
                <MaterialCommunityIcons name="link-variant" size={17} color={color} />
                <Text style={[card.text, styles.flex]}>{comboText(exercises, i)}</Text>
              </View>
            )}
            {g.sets.map((s, j) => (
              <View key={j} style={[styles.line, s.drop && styles.drop]}>
                {s.drop ? (
                  <MaterialCommunityIcons style={styles.index} name="arrow-down-bold" size={17} color={color} accessibilityLabel="Drop-set" />
                ) : (
                  <Text style={[styles.index, { color }]}>{seriesAt(g.sets, j).series + 1}</Text>
                )}
                <Text style={styles.set}>
                  {s.reps} {s.weightKg > 0 ? `× ${kg(s.weightKg)}` : s.reps === 1 ? 'repetição' : 'repetições'}
                </Text>
                {s.record && <Record color={color} text="Carga" />}
                {longest(g) === j && <Record color={color} text="Série" />}
              </View>
            ))}
          </View>
        ))}

        {activity.moves.length > 0 && (
          <View style={card.box}>
            <Text style={styles.exercise}>{activity.modality === 'crossfit' ? 'Movimentos' : 'Exercícios'}</Text>
            {activity.moves.map((m, i) => (
              <View key={i} style={styles.line}>
                <Text style={[styles.set, styles.flex]}>{m.name}</Text>
                {m.reps !== null && <Text style={styles.reps}>{formatNumber(m.reps)} reps</Text>}
              </View>
            ))}
          </View>
        )}

        {!demo &&
          (step === 'idle' ? (
            <TextButton label="Apagar treino" onPress={() => setStep('confirm')} />
          ) : (
            <View style={card.box}>
              <Text style={styles.exercise}>Apagar este treino?</Text>
              <Text style={card.text} accessibilityRole={step === 'error' ? 'alert' : undefined}>
                {step === 'error'
                  ? 'Não deu para apagar. Confira a internet e tente de novo.'
                  : 'Ele sai da lista, do gráfico e da sua sequência. Não dá para desfazer.'}
              </Text>
              <View style={styles.actions}>
                <Pressable style={[card.outline, styles.flex]} onPress={() => setStep('idle')} disabled={step === 'deleting'} accessibilityRole="button">
                  <Text style={card.outlineText}>Manter</Text>
                </Pressable>
                <Pressable style={[card.outline, styles.flex, styles.danger]} onPress={remove} disabled={step === 'deleting'} accessibilityRole="button">
                  <Text style={[card.outlineText, { color: colors.danger }]}>{step === 'deleting' ? 'Apagando…' : 'Apagar'}</Text>
                </Pressable>
              </View>
            </View>
          ))}
      </ScrollView>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 120 },
  missing: { textAlign: 'center', marginTop: 80 },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  title: { fontFamily: fonts.title, fontSize: 24, color: colors.text },
  route: { height: 240 },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 14, columnGap: 24 },
  number: { gap: 2 },
  label: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  value: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text },
  ask: { fontFamily: fonts.bodySemiBold, fontSize: 15, lineHeight: 25 },
  exercise: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  link: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: MIN_TOUCH, marginVertical: -10 },
  pressed: { opacity: 0.7 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  drop: { marginLeft: 30 },
  combo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  index: { width: 20, fontFamily: fonts.titleMedium, fontSize: 15 },
  set: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text },
  reps: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary },
  /** Um embaixo do outro quando a letra do celular é grande. */
  outside: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  half: { flexGrow: 1 },
  out: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, minHeight: 50, borderRadius: 25, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  outText: { fontFamily: fonts.titleMedium, fontSize: 16, color: colors.text },
  actions: { flexDirection: 'row', gap: 10 },
  danger: { borderColor: colors.danger },
}));
