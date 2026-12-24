import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dialog, DialogOption } from '@/components/dialog';
import { Cta, TextButton, type IconName } from '@/components/onboarding/controls';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { useCard } from '@/components/profile/card';
import { modalityLabel } from '@/components/profile/modality-picker';
import { Sheet } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { HealthSheet, StepsCard, StreakMini } from '@/components/training/cards';
import { DayBar } from '@/components/training/day-bar';
import { DayDiscs } from '@/components/training/day-discs';
import { FirstFolder, FolderStack } from '@/components/training/folder-stack';
import { Light } from '@/components/training/light';
import { Bloom, SportPage, type Rect } from '@/components/training/sport-page';
import { RunButton } from '@/components/workouts/run/run-button';
import { useAuth } from '@/lib/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { demoSteps, useDemo } from '@/profile/demo';
import { addDays } from '@/profile/stats';
import { fonts, MIN_TOUCH, themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import { dayDiscs, onDay } from '@/workouts/day';
import { beginPlan, openWorkout, useMyPlans, workoutScreen } from '@/workouts/plan-store';
import { freeLetter, LETTERS, ofSport, rotation, type Plan } from '@/workouts/plans';
import { kmText } from '@/workouts/run';
import { RUN_KINDS } from '@/workouts/run-kinds';
import { closeRun, discardRun, finishRun, NO_ACCOUNT, sendRuns, useRun } from '@/workouts/run-store';
import { chooseSport, leaveSport, useOpenSport } from '@/workouts/sport';
import { SPORTS } from '@/workouts/sports';

const SIDE = 16;
const MAX_WIDTH = 560;
/** Abaixo disso, o botão do canto encostaria na seta do dia. */
const NARROW = 348;

/** Treinar sem partir de uma ficha. A Corrida tem o próprio botão, Iniciar treino, embaixo das fichas. */
const FREE: Record<Exclude<WorkoutModality, 'run'>, { icon: IconName; title: string; hint: string }> = {
  gym: { icon: 'play', title: 'Treinar sem ficha', hint: 'Escolha os exercícios na hora' },
  crossfit: { icon: 'check-bold', title: 'Registrar um WOD', hint: 'Movimentos, formato e resultado' },
  home: { icon: 'check-bold', title: 'Registrar um treino', hint: 'Exercícios, rounds e tempo' },
};

function Choice({ icon, title, hint, color, onPress }: { icon: IconName; title: string; hint: string; color: string; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const card = useCard();
  return (
    <Tap style={styles.choice} onPress={onPress}>
      <View style={[styles.round, { backgroundColor: color }]}>
        <MaterialCommunityIcons name={icon} size={24} color={colors.onColor} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.choiceTitle}>{title}</Text>
        <Text style={card.text}>{hint}</Text>
      </View>
    </Tap>
  );
}

/** Iniciar treino e, se houver, as atividades que ainda não subiram para a conta. */
function FreeRun({ uid, color, width }: { uid: string; color: string; width: number }) {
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
        <RunButton run={open} color={color} width={width} onPress={() => router.push('/corrida')} />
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

/** Volta para a página dos tipos. Os quatro pontos têm as cores e a ordem dos cartões. */
function AllSports({ narrow }: { narrow: boolean }) {
  const { modalities } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.all, narrow && styles.allNarrow]}>
      <Tap style={styles.allButton} onPress={leaveSport} accessibilityLabel="Ver todos os tipos de treino">
        {SPORTS.map((s) => (
          <View key={s} style={[styles.dot, { backgroundColor: modalities[s].color }]} />
        ))}
      </Tap>
    </View>
  );
}

/** A tela de um tipo de treino. Tudo nela é só dele, menos a sequência, que conta todos. */
function SportArea({ sport }: { sport: WorkoutModality }) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace(false);
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const reduce = useReduceMotion();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const activities = useMyActivities(uid);
  const plans = useMyPlans(uid);
  /** Quantos dias atrás a tela mostra; 0 é hoje. */
  const [ago, setAgo] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [open, setOpen] = useState<Awaited<ReturnType<typeof openWorkout>>>(null);
  const [sheet, setSheet] = useState<'health' | 'new' | null>(null);
  const [sorting, setSorting] = useState(false);
  const [failed, setFailed] = useState(false);
  const { color } = modalities[sport];

  // A aba fica aberta de um dia para o outro: ao voltar, "Hoje" precisa ser hoje.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setNow(new Date());
      setFailed(false);
      if (uid) openWorkout(uid, sport).then((w) => alive && setOpen(w));
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        leaveSport();
        return true;
      });
      return () => {
        alive = false;
        back.remove();
      };
    }, [sport, uid]),
  );

  const all = activities.status === 'ready' ? activities.value : [];
  const list = all.filter((a) => a.modality === sport);
  const day = addDays(now, -ago);
  const [last] = onDay(list, day);
  const mine = plans.status === 'ready' ? rotation(ofSport(plans.value, sport), list) : [];
  const ready = plans.status === 'ready' || !isFirebaseConfigured;
  const free = sport === 'run' ? null : FREE[sport];

  const create = () => {
    setSheet(null);
    router.push({ pathname: '/editar-ficha', params: { tipo: sport } });
  };
  const improvise = () => {
    setSheet(null);
    router.push(workoutScreen(sport));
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

  return (
    <View style={styles.screen}>
      <Light color={color} />
      <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={{ paddingTop: 11, paddingBottom: bottom }}>
        <Animated.View entering={reduce ? undefined : FadeIn.duration(TIME.swap)} style={styles.column}>
          <AllSports narrow={width < NARROW} />
          <DayBar ago={ago} onChange={setAgo} now={now} activities={all} color={color} />
          <View style={styles.discs}>
            <DayDiscs
              discs={dayDiscs(list, sport, day)}
              modality={sport}
              width={width}
              onOpen={last && (() => router.push({ pathname: '/atividade/[id]', params: { id: last.id } }))}
              onConnect={() => setSheet('health')}
            />
          </View>

          <View style={styles.body}>
            {activities.status === 'error' && <Text style={card.text}>Não deu para carregar seus treinos. Confira a internet.</Text>}
            {open && (
              <Tap style={[styles.resume, { borderColor: `${color}80` }]} onPress={improvise}>
                <MaterialCommunityIcons name="play-circle" size={22} color={color} />
                <Text style={styles.resumeText}>Continuar o treino aberto</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textSecondary} />
              </Tap>
            )}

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
            {failed && (
              <Text style={card.text} accessibilityRole="alert">
                Não deu para começar o treino. Tente de novo.
              </Text>
            )}
            {plans.status === 'error' ? (
              <Text style={card.text}>Não deu para carregar suas fichas. Confira a internet.</Text>
            ) : mine.length > 0 ? (
              <FolderStack plans={mine} history={list} now={now} width={width - SIDE * 2} uid={uid} sorting={sorting && mine.length > 1} onSorting={setSorting} onOpen={show} onPlay={play} />
            ) : (
              ready && (
                <View>
                  <FirstFolder modality={sport} width={width - SIDE * 2} onCreate={create} />
                  {free && <TextButton label={free.title} onPress={improvise} />}
                </View>
              )
            )}

            {sport === 'run' && <FreeRun uid={uid ?? NO_ACCOUNT} color={color} width={width - SIDE * 2} />}

            <Text style={[styles.section, styles.cardsTitle]} accessibilityRole="header">
              Cards
            </Text>
            <View style={styles.cards}>
              <StepsCard key={ago} steps={demo ? demoSteps(day) : null} color={color} onConnect={() => setSheet('health')} />
              <StreakMini activities={all} now={now} />
            </View>
          </View>
        </Animated.View>

        <HealthSheet visible={sheet === 'health'} onClose={() => setSheet(null)} color={color} />
        {free && (
          <Sheet visible={sheet === 'new'} onClose={() => setSheet(null)} title={modalityLabel(sport)}>
            {freeLetter(mine) ? (
              <Choice icon="folder-plus" title="Nova ficha" hint="Dê o nome que quiser e monte o treino" color={color} onPress={create} />
            ) : (
              <Text style={card.text}>Você já tem {LETTERS.length} fichas deste tipo. Apague uma para criar outra.</Text>
            )}
            <Choice {...free} color={color} onPress={improvise} />
          </Sheet>
        )}
      </ScrollView>
    </View>
  );
}

/** Aba Treinos: a página com todos os tipos e, depois do toque, a tela de um deles. */
export default function TreinosScreen() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const sport = useOpenSport();
  const [bloom, setBloom] = useState<{ color: string; from: Rect } | null>(null);
  const end = useCallback(() => setBloom(null), []);
  const pick = (next: WorkoutModality, from: Rect) => {
    if (!reduce) setBloom({ color: modalities[next].color, from });
    chooseSport(next);
  };
  return (
    <View style={styles.screen}>
      {sport ? <SportArea key={sport} sport={sport} /> : <SportPage onPick={pick} />}
      {bloom && <Bloom {...bloom} onEnd={end} />}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, gap: 2 },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  /** Na linha do dia, no canto. */
  all: { position: 'absolute', left: SIDE, top: 0, zIndex: 1 },
  allNarrow: { left: 4 },
  allButton: { width: MIN_TOUCH, height: MIN_TOUCH, paddingHorizontal: 9, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.raised, flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignContent: 'center', justifyContent: 'center' },
  dot: { width: 9, height: 9, borderRadius: 3 },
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
  start: { marginTop: 14 },
  waiting: { marginTop: 8, marginHorizontal: 4 },
  fell: { marginTop: 10, marginHorizontal: 4 },
  cardsTitle: { marginTop: 20, marginBottom: 9 },
  cards: { flexDirection: 'row', gap: 12 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, padding: 12, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  choiceTitle: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
}));
