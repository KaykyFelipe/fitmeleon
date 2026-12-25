import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useEffectEvent, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { SlideInDown, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Option } from '@/components/hold/drop';
import { frameOf, Holdable } from '@/components/hold/holdable';
import type { Done, Opened } from '@/components/hold/menu';
import { Folder } from '@/components/neon';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { BehindGlass } from '@/components/glass';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { landing } from '@/components/training/launch';
import { PlanMenu, savePlanChange } from '@/components/training/plan-menu';
import { Thumb } from '@/components/workouts/thumb';
import { Papers, PAPERS_ABOVE, PAPERS_IN_MS, PaperTouch } from '@/components/workouts/folder-papers';
import { LastSets } from '@/components/workouts/last-sets';
import { RowMenu } from '@/components/workouts/plan/exercise-rows';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import type { Activity } from '@/profile/types';
import { fonts, GLIDE, MIN_TOUCH, SHUT, themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import { sameName, variantsOf } from '@/workouts/catalog';
import { DO_WITH } from '@/workouts/choose';
import { comboText } from '@/workouts/describe';
import { openExercise } from '@/workouts/open-exercise';
import { beginPlan, openWorkout, savePlan, useMyPlans, workoutScreen } from '@/workouts/plan-store';
import { exerciseText, ofSport, planMeta, swapExercise, type Plan, type PlanExercise } from '@/workouts/plans';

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

/** Folga em cima da pasta: fechada, ela sobe para o lugar dos papéis. */
const TOP = 12;

/**
 * A pasta continua o movimento da que foi tocada na pilha: parte do mesmo lugar, assenta e abre sozinha. Tocar fecha e abre.
 * Abrindo, a frente tomba e os papéis saem. Fechando, os papéis entram primeiro, e só então a frente sobe por cima deles.
 * Tocar em um papel abre o exercício dele, com a evolução.
 */
function OpenFolder({ plan, history, meta, menu }: { plan: Plan; history: Activity[]; meta: string; menu: (opened: Opened, done: Done) => ReactNode }) {
  const styles = useStyles();
  const width = Math.min(useWindowDimensions().width - 32, 338);
  const reduce = useReduceMotion();
  const [from] = useState(() => (reduce ? null : landing(plan.id)));
  const box = useRef<ComponentRef<typeof View>>(null);
  const [opened, setOpened] = useState(true);
  const flap = useSharedValue(reduce ? 1 : 0);
  const papers = useSharedValue(reduce ? 1 : 0);
  /** O papel debaixo do dedo. */
  const finger = useSharedValue(-1);
  /** A ficha de corrida é um roteiro: as partes dela não têm evolução. */
  const touchable = plan.modality !== 'run';
  /** O espaço dos papéis em cima da pasta. */
  const room = useSharedValue(1);
  /** O que falta para a pasta sair do lugar que tinha na pilha. */
  const far = useSharedValue(from ? 1 : 0);
  const gap = useSharedValue({ x: 0, y: 0, scale: 1 });
  const still = useSharedValue(from ? 0 : 1);

  const arrive = useEffectEvent(async () => {
    if (!from) return;
    const frame = await frameOf(box.current);
    if (frame) {
      const own = frame.y + TOP + PAPERS_ABOVE;
      gap.set({ x: from.x - (frame.x + (frame.width - width) / 2), y: from.y - own, scale: from.width / width });
    }
    still.set(1);
    far.set(withDelay(60, withSpring(0, GLIDE)));
  });
  useEffect(() => {
    if (reduce) return;
    void arrive();
    const wait = from ? 170 : 120;
    flap.set(withDelay(wait, withSpring(1, GLIDE)));
    papers.set(withDelay(wait + 90, withTiming(1, { duration: 1 })));
  }, [flap, from, papers, reduce]);

  const toggle = () => {
    const to = opened ? 0 : 1;
    setOpened(!opened);
    if (reduce) {
      flap.set(to);
      papers.set(to);
      room.set(to);
    } else if (to) {
      room.set(withSpring(1, SHUT));
      flap.set(withSpring(1, GLIDE));
      papers.set(withDelay(110, withTiming(1, { duration: 1 })));
    } else {
      papers.set(0);
      flap.set(withDelay(PAPERS_IN_MS, withSpring(0, SHUT)));
      room.set(withDelay(PAPERS_IN_MS, withSpring(0, SHUT)));
    }
  };

  // O número no meio do caminho não é destino: os papéis só recebem dentro ou fora.
  const target = useDerivedValue<number>(() => (papers.get() >= 1 ? 1 : 0));
  const space = useAnimatedStyle(() => ({ paddingTop: TOP + PAPERS_ABOVE * Math.max(0, room.get()) }));
  const landed = useAnimatedStyle(() => {
    const { x, y, scale } = gap.get();
    const k = far.get();
    return { opacity: still.get(), transform: [{ translateX: x * k }, { translateY: y * k }, { scale: 1 + (scale - 1) * k }] };
  });
  return (
    <Animated.View ref={box} style={[styles.folder, space]} collapsable={false}>
      <Animated.View style={[styles.landed, landed]}>
        <Holdable loose preview={(w) => <Folder name={plan.name} meta={meta} modality={plan.modality} width={w} height={HEIGHT} side={0} nameSize={30} />} menu={menu}>
          {(row) => (
            <Tap onPress={row.tapped(toggle)} accessibilityLabel={`${opened ? 'Fechar' : 'Abrir'} a pasta ${plan.name}`} accessibilityHint="Segure para ver as opções">
              <Folder name={plan.name} meta={meta} modality={plan.modality} width={width} height={HEIGHT} side={0} nameSize={30} open={flap}>
                <Papers plan={plan} history={history} open={target} width={width} finger={touchable ? finger : undefined} />
              </Folder>
            </Tap>
          )}
        </Holdable>
      </Animated.View>
      {touchable && opened && <PaperTouch plan={plan} width={width} top={TOP} finger={finger} onOpen={(e) => openExercise(e.name)} />}
    </Animated.View>
  );
}

type ReadyProps = { plan: Plan; /** As fichas do mesmo tipo. */ all: Plan[]; uid: string | undefined; activities: ReturnType<typeof useMyActivities> };

function Ready({ plan, all, uid, activities }: ReadyProps) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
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
                onPress={edit}
                accessibilityRole="button"
                accessibilityLabel="Editar ficha">
                <MaterialCommunityIcons name="pencil-outline" size={23} color={colors.text} />
              </Pressable>
            </View>
          }
        />
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.meta}>{meta}</Text>
          <OpenFolder
            plan={plan} history={history} meta={meta}
            menu={(opened, done) => <PlanMenu {...opened} {...done} plan={plan} all={all} uid={uid} onDeleted={() => router.dismissTo('/treinos')} />}
          />

          <Text style={[card.title, styles.list]} accessibilityRole="header">
            {words.list}
          </Text>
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
                style={({ pressed }) => [card.box, styles.row, pressed && styles.pressed]}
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
          {!words.begin && <Text style={card.text}>Esta ficha é um roteiro para seguir correndo. Para gravar o percurso, toque em Iniciar treino, embaixo das fichas.</Text>}
        </ScrollView>

        {words.begin && (
          <Animated.View entering={reduce ? undefined : SlideInDown.duration(TIME.swap).delay(220)} style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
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
  content: { ...column, paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  meta: { textAlign: 'center', fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  /** Por cima da lista: na chegada, a pasta passa por ela. */
  folder: { alignSelf: 'center', zIndex: 1 },
  landed: { transformOrigin: 'top left' },
  list: { marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 10 },
  pressed: { opacity: 0.7 },
  flex: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  footer: { ...column, paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: colors.divider },
}));
