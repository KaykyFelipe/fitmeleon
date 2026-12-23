import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dialog, DialogOption } from '@/components/dialog';
import { Cta, TextButton, type IconName } from '@/components/onboarding/controls';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { card } from '@/components/profile/card';
import { modalityLabel } from '@/components/profile/modality-picker';
import { Sheet } from '@/components/sheet';
import { Tap } from '@/components/tap';
import { HealthSheet, StepsCard, StreakMini } from '@/components/training/cards';
import { DayBar } from '@/components/training/day-bar';
import { DayDiscs } from '@/components/training/day-discs';
import { FirstFolder, FolderStack } from '@/components/training/folder-stack';
import { Light } from '@/components/training/light';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { RunButton } from '@/components/workouts/run/run-button';
import { useAuth } from '@/lib/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { demoSteps, useDemo } from '@/profile/demo';
import { addDays } from '@/profile/stats';
import { colors, fonts, MIN_TOUCH, MODALITIES, STAGGER, TIME, type WorkoutModality } from '@/theme';
import { dayDiscs, onDay } from '@/workouts/day';
import { beginPlan, openWorkout, useMyPlans, workoutScreen } from '@/workouts/plan-store';
import { freeLetter, LETTERS, ofSport, rotation, type Plan } from '@/workouts/plans';
import { kmText } from '@/workouts/run';
import { RUN_KINDS } from '@/workouts/run-kinds';
import { closeRun, discardRun, finishRun, NO_ACCOUNT, sendRuns, useRun } from '@/workouts/run-store';
import { chooseSport, useSport } from '@/workouts/sport';
import { SPORTS } from '@/workouts/sports';

const SIDE = 16;
const MAX_WIDTH = 560;

/** Treinar sem partir de uma ficha. A Corrida tem o próprio botão, Iniciar treino, embaixo das fichas. */
const FREE: Record<Exclude<WorkoutModality, 'run'>, { icon: IconName; title: string; hint: string }> = {
  gym: { icon: 'play', title: 'Treinar sem ficha', hint: 'Escolha os exercícios na hora' },
  crossfit: { icon: 'check-bold', title: 'Registrar um WOD', hint: 'Movimentos, formato e resultado' },
  home: { icon: 'check-bold', title: 'Registrar um treino', hint: 'Exercícios, rounds e tempo' },
};

function Choice({ icon, title, hint, color, onPress }: { icon: IconName; title: string; hint: string; color: string; onPress: () => void }) {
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

type AreaProps = { sport: WorkoutModality; ago: number; onDay: (ago: number) => void };

/** A tela de um tipo de treino. Tudo nela é só dele, menos a sequência, que conta todos. */
function SportArea({ sport, ago, onDay: setAgo }: AreaProps) {
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace(false);
  const width = Math.min(useWindowDimensions().width, MAX_WIDTH);
  const reduce = useReduceMotion();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const activities = useMyActivities(uid);
  const plans = useMyPlans(uid);
  const [now, setNow] = useState(() => new Date());
  const [open, setOpen] = useState<Awaited<ReturnType<typeof openWorkout>>>(null);
  const [sheet, setSheet] = useState<'health' | 'new' | null>(null);
  const [failed, setFailed] = useState(false);
  const { color } = MODALITIES[sport];

  // A aba fica aberta de um dia para o outro: ao voltar, "Hoje" precisa ser hoje.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setNow(new Date());
      setFailed(false);
      if (uid) openWorkout(uid, sport).then((w) => alive && setOpen(w));
      return () => {
        alive = false;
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
  // Só a musculação guarda carga, e a evolução da ficha é a da carga.
  const evolve = sport === 'gym' ? (plan: Plan) => router.push({ pathname: '/evolucao-ficha/[id]', params: { id: plan.id } }) : undefined;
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
              <Text style={styles.section} accessibilityRole="header">
                Minhas fichas
              </Text>
              <Tap style={styles.add} onPress={() => (free ? setSheet('new') : create())} accessibilityLabel={free ? 'Nova ficha ou treino sem ficha' : 'Nova ficha'}>
                <View style={[styles.plus, { borderColor: `${color}80` }]}>
                  <MaterialCommunityIcons name="plus" size={20} color={color} />
                </View>
              </Tap>
            </View>
            {failed && (
              <Text style={card.text} accessibilityRole="alert">
                Não deu para começar o treino. Tente de novo.
              </Text>
            )}
            {plans.status === 'error' ? (
              <Text style={card.text}>Não deu para carregar suas fichas. Confira a internet.</Text>
            ) : mine.length > 0 ? (
              <FolderStack plans={mine} history={list} now={now} width={width - SIDE * 2} onOpen={show} onPlay={play} onHold={evolve} />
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

/** Quem chega aqui sem ter escolhido, por um link ou por outra tela, escolhe aqui mesmo. */
function Chooser() {
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace(false);
  const reduce = useReduceMotion();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.chooser, { paddingTop: insets.top + 40, paddingBottom: bottom }]}>
      <Text style={styles.question} accessibilityRole="header">
        Qual é o treino?
      </Text>
      <Text style={[card.text, styles.center]}>A aba fica com a cara dele. Para trocar, toque nela de novo ou segure e arraste.</Text>
      <View style={styles.sports}>
        {SPORTS.map((s, i) => (
          <Animated.View key={s} entering={reduce ? undefined : FadeInDown.duration(260).delay(i * STAGGER)}>
            <Tap style={[styles.sport, { backgroundColor: MODALITIES[s].color }]} onPress={() => chooseSport(s)} accessibilityLabel={modalityLabel(s)}>
              <MaterialCommunityIcons name={MODALITY_ICON[s]} size={30} color={colors.onColor} />
              <Text style={styles.sportName}>{modalityLabel(s)}</Text>
            </Tap>
          </Animated.View>
        ))}
      </View>
    </ScrollView>
  );
}

/** Aba Treinos: um tipo de treino por vez, o último aberto. Trocar de tipo mantém o dia. */
export default function TreinosScreen() {
  const sport = useSport();
  const [ago, setAgo] = useState(0);
  return sport ? <SportArea key={sport} sport={sport} ago={ago} onDay={setAgo} /> : <Chooser />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, gap: 2 },
  center: { textAlign: 'center' },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  discs: { marginTop: 6 },
  body: { paddingHorizontal: SIDE, marginTop: 6 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: MIN_TOUCH, marginRight: -6 },
  section: { fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 20, color: colors.text, marginLeft: 4 },
  add: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  resume: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 14, borderRadius: 24, borderWidth: 1, backgroundColor: colors.card },
  resumeText: { flex: 1, fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text },
  start: { marginTop: 14 },
  waiting: { marginTop: 8, marginHorizontal: 4 },
  fell: { marginTop: 10, marginHorizontal: 4 },
  cardsTitle: { marginTop: 20, marginBottom: 9 },
  cards: { flexDirection: 'row', gap: 12 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, padding: 12, borderRadius: 20, borderWidth: 1, borderColor: '#34383d', backgroundColor: colors.card },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  choiceTitle: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  chooser: { paddingHorizontal: 24, gap: 10, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  question: { fontFamily: fonts.title, fontSize: 28, lineHeight: 34, color: colors.text, textAlign: 'center' },
  sports: { gap: 12, marginTop: 20 },
  sport: { flexDirection: 'row', alignItems: 'center', gap: 16, height: 76, paddingHorizontal: 22, borderRadius: 24 },
  sportName: { fontFamily: fonts.title, fontSize: 22, color: colors.onColor },
});
