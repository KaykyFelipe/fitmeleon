import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Option, Spot } from '@/components/hold/drop';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { useCard } from '@/components/profile/card';
import { BehindGlass } from '@/components/glass';
import { ScreenHeader } from '@/components/profile/screen-header';
import { PlanMenu, savePlanChange } from '@/components/training/plan-menu';
import { Thumb } from '@/components/workouts/thumb';
import { LastSets } from '@/components/workouts/last-sets';
import { RowMenu } from '@/components/workouts/plan/exercise-rows';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { fonts, MIN_TOUCH, themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import { sameName, variantsOf } from '@/workouts/catalog';
import { DO_WITH } from '@/workouts/choose';
import { comboText } from '@/workouts/describe';
import { openExercise } from '@/workouts/open-exercise';
import { beginPlan, openWorkout, savePlan, useMyPlans, workoutScreen } from '@/workouts/plan-store';
import { exerciseText, ofSport, planMeta, swapExercise, type Plan, type PlanExercise } from '@/workouts/plans';

/** Título da lista e botão, no jeito de cada treino. A ficha de corrida é um roteiro, sem botão. */
const WORDS: Record<WorkoutModality, { list: string; begin: string | null }> = {
  gym: { list: 'Exercícios', begin: 'Iniciar treino' },
  crossfit: { list: 'Movimentos', begin: 'Registrar WOD' },
  home: { list: 'Exercícios', begin: 'Registrar treino' },
  run: { list: 'Partes da corrida', begin: null },
};

/** "45 repetições em cada round", "6 × 400 m" */
function detail({ modality, rounds, format }: Plan, e: PlanExercise): string {
  if (modality === 'run') return exerciseText(modality, e);
  const each = (rounds ?? 1) > 1 || format === 'AMRAP' || format === 'EMOM';
  return [exerciseText(modality, e), e.reps > 0 && each && 'em cada round'].filter(Boolean).join(' ');
}

type ReadyProps = { plan: Plan; /** As fichas do mesmo tipo. */ all: Plan[]; uid: string | undefined; activities: ReturnType<typeof useMyActivities> };

function Ready({ plan, all, uid, activities }: ReadyProps) {
  const { colors, lift, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const [other, setOther] = useState<{ planId: string | null } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Onde os três pontinhos foram tocados: o menu abre ali. */
  const [asked, setAsked] = useState<Spot | null>(null);
  const [now] = useState(() => new Date());
  const { modality } = plan;

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setConfirming(false);
      if (uid) openWorkout(uid, modality).then((w) => alive && setOther(w));
      return () => {
        alive = false;
      };
    }, [modality, uid]),
  );

  const { color } = modalities[plan.modality];
  const words = WORDS[plan.modality];
  const history = activities.status === 'ready' ? activities.value : [];
  const meta = planMeta(plan, history, now);
  // Um treino já aberto só dá lugar a esta ficha com confirmação.
  const mine = other?.planId === plan.id;

  const evolve = () => router.push({ pathname: '/evolucao-ficha/[id]', params: { id: plan.id } });

  const edit = () => router.push({ pathname: '/editar-ficha', params: { id: plan.id } });
  /** Trocar o equipamento sem sair da ficha: o resto do exercício continua igual. */
  const swap = (i: number, name: string) =>
    void savePlanChange(() => (uid ? savePlan(uid, { ...plan, exercises: swapExercise(plan.exercises, i, name) }, false) : Promise.reject(new Error('sem conta'))), `Agora é ${name.toLowerCase()}`);
  const optionsOf = (e: PlanExercise, i: number): Option[] => [
    { label: 'Como se faz e evolução', icon: 'chart-line', onPress: () => openExercise(e.name) },
    ...variantsOf(e.name)
      .filter((v) => v.kind === 'gym' && !plan.exercises.some((o) => sameName(o.name) === sameName(v.name)))
      .map((v): Option => ({ label: DO_WITH[v.equipment], icon: 'swap-horizontal', onPress: () => swap(i, v.name) })),
    { label: 'Editar ficha', icon: 'pencil-outline', onPress: edit },
  ];

  const begin = async () => {
    if (!uid) return;
    setFailed(false);
    try {
      router.push(await beginPlan(uid, plan, history));
    } catch {
      setFailed(true);
    }
  };

  return (
    <BehindGlass>
      <View style={styles.screen}>
        <ScreenHeader
          title={plan.name}
          fallback="/treinos"
          right={
            <View style={styles.actions}>
              {modality === 'gym' && (
                <Pressable style={({ pressed }) => [styles.edit, pressed && styles.pressed]} onPress={evolve} accessibilityRole="button" accessibilityLabel="Evolução da ficha">
                  <MaterialCommunityIcons name="chart-bar" size={23} color={colors.text} />
                </Pressable>
              )}
              <Pressable
                style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
                onPress={(e) => setAsked({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })}
                accessibilityRole="button"
                accessibilityLabel="Opções da ficha">
                <MaterialCommunityIcons name="dots-horizontal" size={24} color={colors.text} />
              </Pressable>
            </View>
          }
        />
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.head}>
            <View style={styles.flex}>
              <Text style={card.title} accessibilityRole="header">
                {words.list}
              </Text>
              <Text style={styles.meta}>{meta}</Text>
            </View>
            <Pressable style={({ pressed }) => [styles.change, pressed && styles.pressed]} onPress={edit} accessibilityRole="button" accessibilityLabel="Editar ficha">
              <Text style={[styles.changeText, { color: lift(color, 0.2) }]}>Editar ficha</Text>
            </Pressable>
          </View>
          {plan.exercises.map((e, i) => {
            const run = plan.modality === 'run';
            if (modality === 'gym') {
              return (
                <LastSets
                  key={`${i}-${e.name}`} exercise={e} combo={comboText(plan.exercises, i)} index={i} history={history} now={now} color={color}
                  onOpen={() => openExercise(e.name)}
                  menu={(opened, done) => <RowMenu {...opened} {...done} options={optionsOf(e, i)} label={`Abrir ${e.name}`} onOpen={() => openExercise(e.name)} />}
                />
              );
            }
            const line = detail(plan, e);
            return (
              <Pressable
                key={`${i}-${e.name}`}
                style={({ pressed }) => [card.box, styles.row, styles.side, pressed && styles.pressed]}
                onPress={() => openExercise(e.name)}
                disabled={run}
                accessibilityRole={run ? undefined : 'button'}>
                <Thumb name={run ? 'Corrida' : e.name} color={color} />
                <View style={styles.flex}>
                  <Text style={styles.name}>{e.name}</Text>
                  {line !== '' && <Text style={card.text}>{line}</Text>}
                </View>
                {!run && <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />}
              </Pressable>
            );
          })}
          {!words.begin && <Text style={[card.text, styles.side]}>Esta ficha é um roteiro para seguir correndo. Para gravar o percurso, toque em Iniciar corrida, embaixo das fichas.</Text>}
        </ScrollView>

        {words.begin && (
          <Animated.View entering={reduce ? undefined : SlideInDown.duration(TIME.swap)} style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
            {failed && (
              <Text style={card.text} accessibilityRole="alert">
                Não deu para começar o treino. Tente de novo.
              </Text>
            )}
            {other && !mine && <Text style={card.text}>Você tem outro treino aberto. Termine ou apague ele para usar esta ficha.</Text>}
            {other ? (
              <Cta label={mine ? 'Continuar treino' : 'Continuar o treino aberto'} icon="play" onPress={() => router.push(workoutScreen(plan.modality))} color={color} />
            ) : (
              <Cta label={words.begin} icon={plan.modality === 'gym' ? 'play' : 'check-bold'} onPress={begin} busy={Boolean(uid) && activities.status === 'loading'} disabled={!uid} color={color} />
            )}
            {other && !mine && (
              <TextButton
                label={confirming ? 'Toque de novo para apagar o outro treino' : 'Apagar o outro e usar esta ficha'}
                onPress={() => (confirming ? begin() : setConfirming(true))}
              />
            )}
          </Animated.View>
        )}
        {asked && <PlanMenu spot={asked} plan={plan} all={all} uid={uid} onLeave={() => {}} onClosed={() => setAsked(null)} onDeleted={() => router.dismissTo('/treinos')} />}
      </View>
    </BehindGlass>
  );
}

export default function FichaScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const plans = useMyPlans(user?.uid);
  const activities = useMyActivities(user?.uid);
  const list = plans.status === 'ready' ? plans.value : [];
  const plan = list.find((p) => p.id === id);
  if (plan) return <Ready plan={plan} all={ofSport(list, plan.modality)} uid={user?.uid} activities={activities} />;
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Ficha" fallback="/treinos" />
      {plans.status === 'loading' ? (
        <ActivityIndicator style={styles.loading} color={colors.action} />
      ) : (
        <Text style={[card.text, styles.notice]}>
          {plans.status === 'error' ? 'Não deu para carregar esta ficha. Confira a internet e tente de novo.' : 'Esta ficha não existe mais.'}
        </Text>
      )}
    </View>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  loading: { marginTop: 120 },
  notice: { padding: 24, textAlign: 'center' },
  actions: { flexDirection: 'row' },
  edit: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  /** A tabela vai de ponta a ponta. O resto tem a folga em `side`. */
  content: { ...column, paddingBottom: 24, gap: 6 },
  side: { marginHorizontal: 16 },
  head: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, marginBottom: 4 },
  meta: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  change: { minHeight: MIN_TOUCH, paddingHorizontal: 10, justifyContent: 'center' },
  changeText: { fontFamily: fonts.bodySemiBold, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 10 },
  pressed: { opacity: 0.7 },
  flex: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  footer: { ...column, paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: colors.divider },
}));
