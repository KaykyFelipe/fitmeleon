import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { SlideInDown, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dialog, DialogOption } from '@/components/dialog';
import { Folder } from '@/components/neon';
import { Cta, TextButton, type IconName } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { Thumb } from '@/components/workouts/exercise-picker';
import { Papers, PAPERS_ABOVE } from '@/components/workouts/folder-papers';
import { LastSets } from '@/components/workouts/last-sets';
import { useMoveClock } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import type { Activity } from '@/profile/types';
import { fonts, GLIDE, MIN_TOUCH, themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import { comboText } from '@/workouts/describe';
import { openExercise } from '@/workouts/open-exercise';
import { beginPlan, deletePlan, openWorkout, useMyPlans, workoutScreen } from '@/workouts/plan-store';
import { exerciseText, planMeta, type Plan, type PlanExercise } from '@/workouts/plans';

const HEIGHT = 250;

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

/** A pasta abre sozinha ao entrar; tocar nela fecha e abre. */
function OpenFolder({ plan, history, meta, clock, onHold }: { plan: Plan; history: Activity[]; meta: string; clock: ReturnType<typeof useMoveClock>; onHold?: () => void }) {
  const styles = useStyles();
  const width = Math.min(useWindowDimensions().width - 32, 338);
  const reduce = useReduceMotion();
  const [opened, setOpened] = useState(true);
  const open = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    open.set(reduce ? 1 : withDelay(180, withSpring(1, GLIDE)));
  }, [open, reduce]);
  const toggle = () => {
    const to = opened ? 0 : 1;
    open.set(reduce ? to : withSpring(to, GLIDE));
    setOpened(!opened);
  };
  return (
    <View style={styles.folder}>
      <Tap onPress={toggle} onLongPress={onHold} accessibilityLabel={`${opened ? 'Fechar' : 'Abrir'} a pasta ${plan.name}`}>
        <Folder name={plan.name} meta={meta} modality={plan.modality} width={width} height={HEIGHT} side={0} nameSize={30} open={open}>
          <Papers plan={plan} history={history} open={open} width={width} clock={clock} />
        </Folder>
      </Tap>
    </View>
  );
}

/** Botão do topo, ao lado do nome. */
function Action({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable style={({ pressed }) => [styles.action, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <MaterialCommunityIcons name={icon} size={23} color={colors.text} />
    </Pressable>
  );
}

type ReadyProps = { plan: Plan; uid: string | undefined; activities: ReturnType<typeof useMyActivities>; onRemove: () => void };

function Ready({ plan, uid, activities, onRemove }: ReadyProps) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const clock = useMoveClock();
  const demo = useDemo();
  const [removing, setRemoving] = useState(false);
  const [other, setOther] = useState<{ planId: string | null } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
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

  const begin = async () => {
    if (!uid) return;
    setFailed(false);
    try {
      router.push(await beginPlan(uid, plan, history));
    } catch {
      setFailed(true);
    }
  };

  const remove = async () => {
    if (!uid) return;
    setRemoving(false);
    onRemove();
    router.dismissTo('/treinos');
    try {
      await deletePlan(uid, plan.id);
      notify('Ficha apagada', { color });
    } catch (error) {
      const late = error instanceof Error && error.message === 'tempo esgotado';
      notify(late ? 'Sem internet. A ficha é apagada quando ela voltar.' : 'Não deu para apagar. Confira a internet e tente de novo.', { bad: true });
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={plan.name}
        fallback="/treinos"
        right={
          <View style={styles.actions}>
            {modality === 'gym' && <Action icon="chart-bar" label="Evolução da ficha" onPress={evolve} />}
            <Action icon="pencil-outline" label="Editar ficha" onPress={() => router.push({ pathname: '/editar-ficha', params: { id: plan.id } })} />
            <Action
              icon="trash-can-outline"
              label="Apagar ficha"
              onPress={() => (demo ? notify('Os dados de exemplo estão ligados: apagar está desativado.', { bad: true }) : setRemoving(true))}
            />
          </View>
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.meta}>{meta}</Text>
        <OpenFolder plan={plan} history={history} meta={meta} clock={clock} onHold={modality === 'gym' ? evolve : undefined} />

        <Text style={[card.title, styles.list]} accessibilityRole="header">
          {words.list}
        </Text>
        {plan.exercises.map((e, i) => {
          const run = plan.modality === 'run';
          if (modality === 'gym') {
            return (
              <LastSets
                key={`${i}-${e.name}`} exercise={e} combo={comboText(plan.exercises, i)} index={i} history={history} now={now} color={color} clock={clock}
                onOpen={() => openExercise(e.name)}
              />
            );
          }
          const line = detail(plan, e);
          return (
            <Pressable
              key={`${i}-${e.name}`}
              style={({ pressed }) => [card.box, styles.row, pressed && styles.pressed]}
              onPress={() => openExercise(e.name)}
              disabled={run}
              accessibilityRole={run ? undefined : 'button'}>
              <Thumb name={run ? 'Corrida' : e.name} color={color} clock={clock} />
              <View style={styles.flex}>
                <Text style={styles.name}>{e.name}</Text>
                {line !== '' && <Text style={card.text}>{line}</Text>}
              </View>
              {!run && <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />}
            </Pressable>
          );
        })}
        {!words.begin && <Text style={card.text}>Esta ficha é um roteiro para seguir correndo. Para gravar o percurso, toque em Iniciar treino, embaixo das fichas.</Text>}
      </ScrollView>

      {words.begin && (
        <Animated.View entering={reduce ? undefined : SlideInDown.duration(TIME.swap).delay(380)} style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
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

      {removing && (
        <Dialog
          title={`Apagar “${plan.name}”?`}
          text="A ficha some, e não dá para desfazer. Os treinos que você já fez continuam no histórico."
          onClose={() => setRemoving(false)}>
          <Cta label="Manter a ficha" color={color} onPress={() => setRemoving(false)} />
          <DialogOption label="Apagar" danger onPress={remove} />
        </Dialog>
      )}
    </View>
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
  /** A ficha que a pessoa apagou: ela sai da lista antes de a tela terminar de fechar. */
  const [removed, setRemoved] = useState<Plan | null>(null);
  const plan = removed ?? (plans.status === 'ready' ? plans.value.find((p) => p.id === id) : undefined);
  if (plan) return <Ready plan={plan} uid={user?.uid} activities={activities} onRemove={() => setRemoved(plan)} />;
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
  action: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  content: { ...column, paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  meta: { textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  folder: { alignSelf: 'center', paddingTop: PAPERS_ABOVE + 6 },
  list: { marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 10 },
  pressed: { opacity: 0.7 },
  flex: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  footer: { ...column, paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: colors.divider },
}));
