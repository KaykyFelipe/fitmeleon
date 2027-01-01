import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ComponentType } from 'react';
import { BackHandler, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ARRIVE, LeonStage, useLeon } from '@/components/leon/stage';
import { Chapter } from '@/components/onboarding/chapter';
import { Glow } from '@/components/onboarding/glow';
import { DirectionContext } from '@/components/onboarding/reveal';
import { StepContext } from '@/components/onboarding/step';
import { BirthStep, CommunityStep, NameStep, PrivacyStep, SexStep, SourceStep, StreakStep, UsernameStep } from '@/components/onboarding/steps/about';
import { GoalStep, HeightStep, PaceStep, ProjectionStep, ShapeStep, TargetStep, WeightStep } from '@/components/onboarding/steps/body';
import { AccountStep, HealthStep, NotificationsStep } from '@/components/onboarding/steps/finish';
import { DietStep, MealsStep } from '@/components/onboarding/steps/food';
import { JourneyStep, MathStep } from '@/components/onboarding/steps/numbers';
import { PlansStep, SummaryStep } from '@/components/onboarding/steps/summary';
import { ActivityStep, LevelStep, ModalitiesStep, MusclesStep, PlaceStep, RoutineStep } from '@/components/onboarding/steps/training';
import { Pressable } from '@/components/pressable';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useDraft } from '@/onboarding/draft';
import { canContinue, FIRST_STEP, isChapter, nextStep, previousStep, progress, visibleSteps, type Answers, type StepId } from '@/onboarding/flow';
import { MIN_TOUCH, type Theme, themed, useTheme } from '@/theme';

const SCREENS: Partial<Record<StepId, ComponentType>> = {
  nome: NameStep,
  usuario: UsernameStep,
  aniversario: BirthStep,
  sexo: SexStep,
  origem: SourceStep,
  sequencia: StreakStep,
  comunidade: CommunityStep, privacidade: PrivacyStep,
  objetivo: GoalStep,
  biotipo: ShapeStep,
  altura: HeightStep,
  peso: WeightStep,
  meta: TargetStep,
  ritmo: PaceStep,
  projecao: ProjectionStep,
  modalidades: ModalitiesStep,
  experiencia: LevelStep,
  musculos: MusclesStep,
  rotina: RoutineStep,
  local: PlaceStep,
  'dia-a-dia': ActivityStep,
  refeicoes: MealsStep,
  alimentacao: DietStep,
  'cap-contas': MathStep,
  'cap-numeros': JourneyStep,
  resumo: SummaryStep,
  planos: PlansStep,
  avisos: NotificationsStep,
  saude: HealthStep,
  conta: AccountStep,
};

/** Telas com um lugar para o Leon. Nas outras, ele fica em cima da barra de progresso. */
const STAGED = new Set<StepId>(['aniversario', 'altura', 'peso', 'ritmo', 'resumo', 'planos', 'saude', 'conta']);
const PERCH = 30;

/** A cor do app acompanha a pessoa: laranja na comida, a última modalidade escolhida no resto. */
function accent(step: StepId, answers: Answers, { colors, modalities }: Theme): string {
  if (step === 'cap-prato' || step === 'refeicoes' || step === 'alimentacao') return modalities.meal.color;
  const last = answers.modalities.at(-1);
  return last ? modalities[last].color : colors.action;
}

const EXIT = 180;

export default function OnboardingScreen() {
  const styles = useStyles();
  const { loaded } = useDraft();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      {loaded && (
        <LeonStage header={insets.top + 8 + MIN_TOUCH}>
          <Flow />
        </LeonStage>
      )}
    </View>
  );
}

function Flow() {
  const theme = useTheme();
  const { colors } = theme;
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reduce = useReduceMotion();
  const { answers, step: saved, update, goTo } = useDraft();
  const { user, signOut } = useAuth();
  const [today] = useState(() => new Date());
  const [direction, setDirection] = useState<1 | -1>(1);
  const leaving = useRef(false);
  const shown = useSharedValue(1);
  const side = useSharedValue(1);

  const step = visibleSteps(answers).includes(saved) ? saved : FIRST_STEP;
  const chapter = isChapter(step);
  const staged = chapter || STAGED.has(step);
  const [tone, setTone] = useState<string | null>(null);
  const color = tone ?? accent(step, answers, theme);
  const { act, root, scroll } = useLeon();
  const track = useRef<ComponentRef<typeof View>>(null);
  const perched = useRef(false);
  const share = chapter ? 0 : progress(step, answers);

  /** Sem lugar na tela, ele anda pela barra e para onde a pessoa está. */
  const perch = () => {
    if (staged) {
      perched.current = false;
      return;
    }
    if (!root.current) return;
    track.current?.measureLayout(root.current, (x, y, width) => {
      const to = { x: x + Math.max(PERCH / 2, width * share), y: y + 1, size: PERCH };
      act(
        [
          perched.current ? { do: 'walk', at: 0.1, to, time: 0.5 } : { do: 'jump', at: 0.1, to, time: ARRIVE - 0.1, high: 40 },
          { do: 'face', at: 0.1, face: 'calm' }, { do: 'side', at: ARRIVE, side: share > 0.5 ? -1 : 1 }, { do: 'look', at: ARRIVE, x: 0.3, y: 0.8 },
        ],
        true,
      );
      perched.current = true;
    });
  };
  const settle = useRef(perch);
  useEffect(() => {
    settle.current = perch;
  });
  useEffect(() => settle.current(), [step]);

  /** Cada resposta ganha um pulinho dele. */
  const answer = (patch: Partial<Answers>) => {
    update(patch);
    if (perched.current && !('name' in patch) && !('username' in patch)) act([{ do: 'hop', power: 0.5 }, { do: 'face', at: 0.08, face: 'happy' }, { do: 'face', at: 0.9, face: 'calm' }]);
  };

  const swap = (target: StepId) => {
    setTone(null);
    scroll.set(0);
    goTo(target);
    shown.set(1);
    leaving.current = false;
  };

  /** Sai a tela atual, troca, e a nova entra em cascata. */
  const move = (target: StepId, to: 1 | -1) => {
    if (leaving.current) return;
    setDirection(to);
    if (reduce) {
      swap(target);
      return;
    }
    leaving.current = true;
    side.set(to);
    shown.set(
      withTiming(0, { duration: EXIT, easing: Easing.in(Easing.quad) }, () => {
        scheduleOnRN(swap, target);
      }),
    );
  };

  const next = (patch: Partial<Answers> = {}) => {
    if (leaving.current) return;
    if (Object.keys(patch).length > 0) update(patch);
    const target = nextStep(step, { ...answers, ...patch });
    if (target) move(target, 1);
  };

  const back = () => {
    const target = previousStep(step, answers);
    if (target) move(target, -1);
    // Já conectada, sair do cadastro é sair da conta.
    else if (user) void signOut();
    else if (router.canGoBack()) router.back();
    else router.replace('/boas-vindas');
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => subscription.remove();
  });

  const body = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ translateX: (1 - shown.get()) * -36 * side.get() }] }));
  const Screen = SCREENS[step];

  return (
    <StepContext.Provider value={{ answers, set: answer, next, color, tone: setTone, staged, today, canContinue: canContinue(step, answers, today) }}>
      <Glow color={color} strength={chapter ? 0.42 : 0.2} />
      <View style={[styles.column, { paddingTop: insets.top + 8 }]}>
        <Animated.View style={[styles.header, { opacity: chapter ? 0 : 1, transitionProperty: 'opacity', transitionDuration: 250 }]} pointerEvents={chapter ? 'none' : 'auto'}>
          <Pressable style={styles.back} onPress={back} accessibilityRole="button" accessibilityLabel="Voltar">
            <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
          </Pressable>
          <View ref={track} collapsable={false} style={styles.track} accessibilityRole="progressbar" aria-valuenow={Math.round(share * 100)} aria-valuemin={0} aria-valuemax={100} accessibilityLabel="Progresso">
            <Animated.View
              style={[styles.fill, { width: `${share * 100}%`, backgroundColor: color, transitionProperty: ['width', 'backgroundColor'], transitionDuration: 450 }]}
            />
          </View>
          <View style={styles.back} />
        </Animated.View>
        <DirectionContext.Provider value={direction}>
          <Animated.View style={[styles.flex, body]} key={step}>
            {Screen ? <Screen /> : <Chapter id={step} />}
          </Animated.View>
        </DirectionContext.Provider>
      </View>
    </StepContext.Provider>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  flex: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 4 },
  back: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.cardBorder, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2 },
}));
