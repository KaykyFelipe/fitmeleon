import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ClearEdge } from '@/components/apple-bar';
import { Dialog, DialogOption } from '@/components/dialog';
import { useConnect } from '@/components/health/connect';
import { Cta, TextButton, type IconName } from '@/components/onboarding/controls';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { useCard } from '@/components/profile/card';
import { Sheet } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { StepsCard, StreakMini } from '@/components/training/cards';
import { DayBar } from '@/components/training/day-bar';
import { DayDiscs } from '@/components/training/day-discs';
import { FirstFolder, FolderStack } from '@/components/training/folder-stack';
import { Light } from '@/components/training/light';
import { Bloom, type Rect } from '@/components/training/sport-bloom';
import { DRAWINGS } from '@/components/training/sport-face';
import { SportPage } from '@/components/training/sport-page';
import { MoveFigure, useMoveClock } from '@/components/workouts/move-figure';
import { RunButton } from '@/components/workouts/run/run-button';
import { useAuth } from '@/lib/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { useReduceMotion } from '@/lib/motion';
import { withCalories } from '@/lib/steps/daily';
import { useDaySteps, useHealthLink, useHealthWorkouts } from '@/lib/steps/store';
import { useMyActivities } from '@/profile/data';
import { demoSteps, useDemo } from '@/profile/demo';
import { addDays } from '@/profile/stats';
import { floating, fonts, MIN_TOUCH, SHUT, themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import { dayDiscs, onDay } from '@/workouts/day';
import { useRunning } from '@/workouts/live-store';
import { beginPlan, openWorkout, useMyPlans, workoutScreen } from '@/workouts/plan-store';
import { freeLetter, LETTERS, ofSport, rotation, type Plan } from '@/workouts/plans';
import { kmText } from '@/workouts/run';
import { RUN_KINDS, type RunKind } from '@/workouts/run-kinds';
import { closeRun, discardRun, finishRun, NO_ACCOUNT, sendRuns, useRun } from '@/workouts/run-store';
import { chooseSport, leaveSport, useOpenSport } from '@/workouts/sport';
import { hasPlans, kindOfSport, ofThisSport, SPORT, type Sport } from '@/workouts/sports';

const SIDE = 16;
const MAX_WIDTH = 560;
/** Puxar a tela para a direita volta para a página dos esportes: quanto andar, em parte da largura, ou com que pressa. */
const LET_GO = 0.32;
const FLICK = 650;
/** Quanto o dedo anda até a tela ir junto: menos que isso ainda pode ser rolagem. */
const SLACK = 14;
/** A página dos esportes fica pronta por baixo pouco depois de a tela assentar, para já estar lá quando a pessoa puxar. */
const READY_MS = 900;

/** Treinar sem partir de uma ficha. O que o GPS grava tem o próprio botão. */
const FREE: Record<Exclude<WorkoutModality, 'run'>, { icon: IconName; title: string }> = {
  gym: { icon: 'play', title: 'Treinar sem ficha' },
  crossfit: { icon: 'check-bold', title: 'Registrar um WOD' },
  home: { icon: 'check-bold', title: 'Registrar um treino' },
};

function Choice({ icon, title, color, onPress }: { icon: IconName; title: string; color: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Tap style={styles.choice} onPress={onPress}>
      <View style={[styles.round, { backgroundColor: color }]}>
        <MaterialCommunityIcons name={icon} size={24} color={colors.onColor} />
      </View>
      <Text style={styles.choiceTitle}>{title}</Text>
    </Tap>
  );
}

/** Iniciar a atividade e, se houver, as que ainda não subiram para a conta. */
function FreeRun({ kind, uid, color, width }: { kind: RunKind; uid: string; color: string; width: number }) {
  const styles = useStyles();
  const card = useCard();
  const { run, waiting, sending, fell } = useRun(uid);
  const [asking, setAsking] = useState(false);
  const open = run?.session.endedAt === null ? run : null;
  const { word } = RUN_KINDS[open?.session.kind ?? 'run'];
  const end = (how: () => Promise<void>) => {
    setAsking(false);
    how();
  };
  useFocusEffect(
    useCallback(() => {
      sendRuns(uid);
    }, [uid]),
  );
  return (
    <>
      <View style={styles.start}>
        <RunButton kind={kind} run={open} color={color} width={width} onPress={() => router.push({ pathname: '/corrida', params: { tipo: kind } })} />
      </View>
      {open && fell && (
        <View style={styles.fell}>
          <Text style={card.text}>A tela da {word} fechou sozinha. A {word} pausou, e o que ela gravou está guardado.</Text>
          <TextButton label={`Encerrar esta ${word}`} onPress={() => setAsking(true)} />
        </View>
      )}
      {asking && (
        <Dialog title={`Encerrar a ${word}?`} text={`Ela gravou ${kmText(open?.session.distanceM ?? 0)} km.`} onClose={() => setAsking(false)}>
          <Cta label="Guardar" color={color} onPress={() => end(async () => (await finishRun(), closeRun()))} />
          <DialogOption label="Descartar" danger onPress={() => end(discardRun)} />
        </Dialog>
      )}
      {waiting > 0 && !sending && (
        <Text style={[card.text, styles.waiting]}>
          {waiting === 1 ? '1 atividade guardada neste aparelho. Ela sobe' : `${waiting} atividades guardadas neste aparelho. Elas sobem`} para a sua conta quando a internet voltar.
        </Text>
      )}
    </>
  );
}

/** A tela saiu pela direita: agora sim ela fecha. Fora do componente, porque o otimizador do React a tiraria de dentro do gesto. */
function gone(done?: boolean) {
  'worklet';
  if (done) scheduleOnRN(leaveSport);
}

type AreaProps = {
  sport: Sport;
  /** Quanto a tela já foi puxada para a direita. */
  pull: SharedValue<number>;
  /** Começou a puxar: a página dos esportes precisa estar por baixo. */
  onPull: () => void;
};

/** O manequim no lugar das fichas, nos esportes que não têm. */
function Figure({ sport, color, width }: { sport: Sport; color: string; width: number }) {
  const styles = useStyles();
  const clock = useMoveClock(useIsFocused());
  return (
    <View style={styles.figure}>
      <MoveFigure id={DRAWINGS[sport].wide.id} color={color} size={Math.min(width, 250)} clock={clock} />
    </View>
  );
}

/** A tela de um esporte. Tudo nela é só dele, menos a sequência, que conta todos. Puxar para a direita volta para a página dos esportes. */
function SportArea({ sport, pull, onPull }: AreaProps) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace(false);
  const window = useWindowDimensions();
  const width = Math.min(window.width, MAX_WIDTH);
  const reduce = useReduceMotion();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const activities = useMyActivities(uid);
  const plans = useMyPlans(uid);
  /** Quantos dias atrás a tela mostra; 0 é hoje. */
  const [ago, setAgo] = useState(0);
  const [now, setNow] = useState(() => new Date());
  /** O registro pela metade. O treino de musculação fica na barra em cima das abas. */
  const [draft, setDraft] = useState<Awaited<ReturnType<typeof openWorkout>>>(null);
  const live = useRunning();
  const { label, type } = SPORT[sport];
  const kind = kindOfSport(sport);
  const folders = hasPlans(sport);
  const open = type === 'gym' ? live : draft;
  const [sheet, setSheet] = useState<'new' | null>(null);
  const [sorting, setSorting] = useState(false);
  const [swiped, setSwiped] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const { color } = modalities[type];

  const goBack = useCallback(() => {
    if (reduce) return leaveSport();
    onPull();
    pull.set(withTiming(window.width, { duration: TIME.swap, easing: Easing.out(Easing.cubic) }, gone));
  }, [onPull, pull, reduce, window.width]);

  // A aba fica aberta de um dia para o outro: ao voltar, "Hoje" precisa ser hoje.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setNow(new Date());
      setFailed(false);
      if (uid) openWorkout(uid, type).then((w) => alive && setDraft(w));
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack();
        return true;
      });
      return () => {
        alive = false;
        back.remove();
      };
    }, [goBack, type, uid]),
  );

  const all = activities.status === 'ready' ? activities.value : [];
  const list = ofThisSport(all, sport);
  const day = addDays(now, -ago);
  const link = useHealthLink(uid);
  const connect = useConnect(uid, color);
  const steps = useDaySteps(link, day);
  // Enquanto lê o que está ligado, o cartão espera em vez de convidar.
  const linked = link === undefined || Boolean(link?.steps);
  const workouts = useHealthWorkouts(link);
  const [last] = onDay(list, day);
  const mine = plans.status === 'ready' ? rotation(ofSport(plans.value, type), list) : [];
  const ready = plans.status === 'ready' || !isFirebaseConfigured;
  const free = type === 'run' ? null : FREE[type];

  const create = () => {
    setSheet(null);
    router.push({ pathname: '/editar-ficha', params: { tipo: type } });
  };
  const improvise = () => {
    setSheet(null);
    router.push(workoutScreen(type));
  };
  const show = (plan: Plan) => router.push({ pathname: '/ficha/[id]', params: { id: plan.id } });
  const play = async (plan: Plan) => {
    // Sem conta não há onde guardar, e um treino já aberto só dá lugar com confirmação: a ficha explica os dois.
    if (!uid || open) return show(plan);
    try {
      router.push(await beginPlan(uid, plan, list));
    } catch {
      setFailed(true);
    }
  };

  const back = Gesture.Pan()
    .enabled(!sorting)
    .activeOffsetX(SLACK)
    .failOffsetX(-SLACK)
    .failOffsetY([-SLACK, SLACK])
    .onStart(() => scheduleOnRN(onPull))
    .onUpdate((e) => pull.set(Math.max(0, e.translationX - SLACK)))
    .onEnd((e) => {
      const go = pull.get() > 0 && (e.velocityX > FLICK || (pull.get() > window.width * LET_GO && e.velocityX > -FLICK));
      if (!go) return pull.set(withSpring(0, SHUT));
      // Sai com a pressa do dedo, sem arrastar o fim.
      const left = window.width - pull.get();
      const duration = Math.max(120, Math.min(TIME.swap, (left / Math.max(e.velocityX, 900)) * 1000));
      pull.set(withTiming(window.width, { duration, easing: Easing.out(Easing.quad) }, gone));
    })
    .onFinalize((_, done) => {
      if (!done && pull.get() > 0) pull.set(withSpring(0, SHUT));
    });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: pull.get() }] }));

  return (
    <GestureDetector gesture={back} touchAction="pan-y">
      <Animated.View style={[StyleSheet.absoluteFill, styles.area, slide]} collapsable={false}>
        <Light color={color} />
        <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={{ paddingTop: 11, paddingBottom: bottom }} onScrollBeginDrag={() => setSwiped(null)}>
          <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.swap)} style={styles.column}>
            <DayBar ago={ago} onChange={setAgo} now={now} activities={all} color={color} />
            <View style={styles.discs}>
              <DayDiscs
                discs={dayDiscs(withCalories(list, workouts), type, day, kind === 'ride')}
                modality={type}
                width={width}
                onOpen={last && (() => router.push({ pathname: '/atividade/[id]', params: { id: last.id } }))}
                onConnect={link === null ? () => void connect() : undefined}
              />
            </View>

            <View style={styles.body}>
              {activities.status === 'error' && <Text style={card.text}>Não deu para carregar seus treinos. Confira a internet.</Text>}
              {draft && type !== 'gym' && (
                <Tap style={[styles.resume, { borderColor: `${color}80` }]} onPress={improvise}>
                  <MaterialCommunityIcons name="play-circle" size={22} color={color} />
                  <Text style={styles.resumeText}>Continuar o treino aberto</Text>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textSecondary} />
                </Tap>
              )}

              {!folders && <Figure sport={sport} color={color} width={width - SIDE * 2} />}
              {folders && (
                <View style={styles.head}>
                  <View style={styles.flex}>
                    <Text style={styles.section} accessibilityRole="header">
                      Minhas fichas
                    </Text>
                    {sorting && (
                      <Animated.Text entering={reduce ? undefined : FadeIn.duration(TIME.fade)} style={styles.tip}>
                        Arraste. A da frente é a próxima.
                      </Animated.Text>
                    )}
                  </View>
                  {sorting ? (
                    <Tap style={[styles.ready, { backgroundColor: color }]} onPress={() => setSorting(false)}>
                      <Text style={styles.readyText}>Pronto</Text>
                    </Tap>
                  ) : (
                    <Tap style={styles.add} onPress={() => (free ? setSheet('new') : create())} accessibilityLabel={free ? 'Nova ficha ou treino sem ficha' : 'Nova ficha'}>
                      <View style={[styles.plus, { borderColor: `${color}80` }]}>
                        <MaterialCommunityIcons name="plus" size={20} color={color} />
                      </View>
                    </Tap>
                  )}
                </View>
              )}
              {failed && (
                <Text style={card.text} accessibilityRole="alert">
                  Não deu para começar o treino. Tente de novo.
                </Text>
              )}
              {!folders ? null : plans.status === 'error' ? (
                <Text style={card.text}>Não deu para carregar suas fichas. Confira a internet.</Text>
              ) : mine.length > 0 ? (
                <FolderStack
                  plans={mine} history={list} now={now} width={width - SIDE * 2} uid={uid} sorting={sorting && mine.length > 1} onSorting={setSorting}
                  swiped={swiped} onSwiped={setSwiped} onOpen={show} onPlay={play}
                />
              ) : (
                ready && (
                  <View>
                    <FirstFolder modality={type} width={width - SIDE * 2} onCreate={create} />
                    {free && <TextButton label={free.title} onPress={improvise} />}
                  </View>
                )
              )}

              {kind && <FreeRun kind={kind} uid={uid ?? NO_ACCOUNT} color={color} width={width - SIDE * 2} />}

              <Text style={[styles.section, styles.cardsTitle]} accessibilityRole="header">
                Cards
              </Text>
              <View style={styles.cards}>
                <StepsCard
                  key={ago} steps={demo ? demoSteps(day) : linked ? steps : 'off'} color={color}
                  onPress={() => (linked ? router.push('/configuracoes') : void connect())}
                />
                <StreakMini activities={all} now={now} />
              </View>
            </View>
          </Animated.View>

          {free && (
            <Sheet visible={sheet === 'new'} onClose={() => setSheet(null)} title={label}>
              {freeLetter(mine) ? (
                <Choice icon="folder-plus" title="Nova ficha" color={color} onPress={create} />
              ) : (
                <Text style={card.text}>Você já tem {LETTERS.length} fichas deste tipo. Apague uma para criar outra.</Text>
              )}
              <Choice {...free} color={color} onPress={improvise} />
            </Sheet>
          )}
          <ClearEdge />
        </ScrollView>
      </Animated.View>
    </GestureDetector>
  );
}

/** Aba Treinos: a página com os esportes da pessoa e, depois do toque, a tela de um deles. */
export default function TreinosScreen() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const sport = useOpenSport();
  const [bloom, setBloom] = useState<{ sport: Sport; from: Rect } | null>(null);
  const picked = bloom?.sport;
  const start = useCallback(() => picked && chooseSport(picked), [picked]);
  const end = useCallback(() => setBloom(null), []);
  const { width } = useWindowDimensions();
  const pull = useSharedValue(0);
  const [under, setUnder] = useState(false);
  const onPull = useCallback(() => setUnder(true), []);
  useLayoutEffect(() => {
    // Só depois de a tela que saiu ter saído: antes, ela piscaria de volta no lugar.
    pull.set(0);
  }, [pull, sport]);
  useEffect(() => {
    if (!sport) return;
    const timer = setTimeout(() => setUnder(true), READY_MS);
    return () => {
      clearTimeout(timer);
      setUnder(false);
    };
  }, [sport]);
  // Por baixo, a página vem um pouco de trás, na metade do passo da tela que sai.
  const page = useAnimatedStyle(() => {
    if (!sport) return { display: 'flex', opacity: 1, transform: [{ translateX: 0 }] };
    const k = Math.min(1, pull.get() / width);
    return { display: pull.get() > 0 ? 'flex' : 'none', opacity: 0.35 + 0.65 * k, transform: [{ translateX: (k - 1) * width * 0.24 }] };
  }, [sport, width]);
  const pick = (next: Sport, from: Rect) => {
    if (reduce) chooseSport(next);
    else if (!bloom) setBloom({ sport: next, from });
  };
  return (
    <View style={styles.screen}>
      {(!sport || under) && (
        <Animated.View style={[styles.flexOnly, page]} aria-hidden={sport !== null}>
          <SportPage onPick={pick} waiting={sport !== null} />
        </Animated.View>
      )}
      {sport && <SportArea key={sport} sport={sport} pull={pull} onPull={onPull} />}
      {bloom && <Bloom color={modalities[SPORT[bloom.sport].type].color} from={bloom.from} ready={sport !== null} onStart={start} onEnd={end} />}
    </View>
  );
}

const useStyles = themed(({ colors, shadow }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flexOnly: { flex: 1 },
  /** Tapa a página dos esportes, que fica por baixo. */
  area: { backgroundColor: colors.background, ...floating(`-8px 0 28px ${shadow(0.35)}`) },
  flex: { flex: 1, gap: 2 },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  discs: { marginTop: 6 },
  body: { paddingHorizontal: SIDE, marginTop: 6 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: MIN_TOUCH, marginRight: -6 },
  section: { fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 20, color: colors.text, marginLeft: 4 },
  add: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tip: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary, marginLeft: 4 },
  ready: { height: 36, paddingHorizontal: 18, marginRight: 6, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  readyText: { fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.onColor },
  resume: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, backgroundColor: colors.card },
  resumeText: { flex: 1, fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
  figure: { alignItems: 'center', marginTop: 10 },
  start: { marginTop: 14 },
  waiting: { marginTop: 8, marginHorizontal: 4 },
  fell: { marginTop: 10, marginHorizontal: 4 },
  cardsTitle: { marginTop: 20, marginBottom: 9 },
  cards: { flexDirection: 'row', gap: 12 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, padding: 12, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  choiceTitle: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
}));
