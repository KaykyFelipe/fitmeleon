import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import { BackHandler, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Chapter } from '@/components/onboarding/chapter';
import { Glow } from '@/components/onboarding/glow';
import { DirectionContext } from '@/components/onboarding/reveal';
import { StepContext } from '@/components/onboarding/step';
import { BirthStep, CommunityStep, NameStep, SexStep, SourceStep, StreakStep, UsernameStep } from '@/components/onboarding/steps/about';
import { GoalStep, HeightStep, PaceStep, ProjectionStep, ShapeStep, TargetStep, WeightStep } from '@/components/onboarding/steps/body';
import { AccountStep, HealthStep, NotificationsStep } from '@/components/onboarding/steps/finish';
import { DietStep, MealsStep } from '@/components/onboarding/steps/food';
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
  comunidade: CommunityStep,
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
  avisos: NotificationsStep,
  saude: HealthStep,
  conta: AccountStep,
};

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
  return <View style={styles.screen}>{loaded && <Flow />}</View>;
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
  const color = accent(step, answers, theme);

  const swap = (target: StepId) => {
    goTo(target);
    shown.set(1);
    leaving.current = false;
  };

  /** Sai a tela atual, troca, e a nova entra em cascata. */
  const move = (target: StepId, to: 1 | -1) => {
    if (leaving.current) return;
    setDirection(to);
    if (reduce) {
      goTo(target);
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
  const share = chapter ? 0 : progress(step, answers);

  return (
    <StepContext.Provider value={{ answers, set: update, next, color, today, canContinue: canContinue(step, answers, today) }}>
      <Glow color={color} strength={chapter ? 0.42 : 0.2} />
      <View style={[styles.column, { paddingTop: insets.top + 8 }]}>
        <Animated.View style={[styles.header, { opacity: chapter ? 0 : 1, transitionProperty: 'opacity', transitionDuration: 250 }]} pointerEvents={chapter ? 'none' : 'auto'}>
          <Pressable style={styles.back} onPress={back} accessibilityRole="button" accessibilityLabel="Voltar">
            <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
          </Pressable>
          <View style={styles.track} accessibilityRole="progressbar" aria-valuenow={Math.round(share * 100)} aria-valuemin={0} aria-valuemax={100} accessibilityLabel="Progresso">
            <Animated.View
              style={[styles.fill, { width: `${share * 100}%`, backgroundColor: color, transitionProperty: ['width', 'backgroundColor'], transitionDuration: 450 }]}
            />
          </View>
          <View style={styles.back} />
        </Animated.View>
        <DirectionContext.Provider value={direction}>
          <Animated.View style={[styles.flex, body]} key={step}>
            {chapter ? <Chapter id={step} /> : Screen && <Screen />}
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
