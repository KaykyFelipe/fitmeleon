import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Mark } from '@/components/neon/folder';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { modalityLabel } from '@/components/profile/modality-picker';
import { Tap } from '@/components/tap';
import { MoveFigure, useMoveClock, type Look } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { formatLongDay } from '@/lib/format';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { fonts, mix, STAGGER, type Theme, themed, TIME, useTheme, type WorkoutModality } from '@/theme';
import type { Load } from '@/workouts/catalog';
import { moveBox, type MoveId } from '@/workouts/figure';
import type { Muscle } from '@/workouts/muscles';
import { openWorkout, useMyPlans } from '@/workouts/plan-store';
import { NO_ACCOUNT, useRun } from '@/workouts/run-store';
import { useSport } from '@/workouts/sport';
import { sportLine, sportOrder, SPORTS } from '@/workouts/sports';

const SIDE = 16;
const MAX_WIDTH = 560;
const RADIUS = 26;
const GAP = 10;
const TOP = 14;
/** Data, pergunta e a folga até o primeiro cartão. */
const HEAD = 74;
/** Quanto o cartão grande é mais alto que os outros. */
const BIG = 1.77;
const [MIN_CARD, MAX_CARD] = [88, 132];

/**
 * O boneco de cada tipo. Altura e distância de baixo são partes da altura do cartão.
 * `clear` é a parte da largura dele em que o texto não entra: na altura do texto, o de pé tem folga à esquerda, e o deitado, não.
 */
type Drawing = { move: MoveId; load: Load; muscle: Muscle; height: number; bottom: number; right: number; clear: number };
const DRAWINGS: Record<WorkoutModality, Drawing> = {
  gym: { move: 'row', load: 'bar', muscle: 'back', height: 0.87, bottom: 0.04, right: 14, clear: 0.75 },
  run: { move: 'run', load: 'none', muscle: 'quads', height: 0.87, bottom: 0.06, right: 24, clear: 0.85 },
  crossfit: { move: 'swing', load: 'bell', muscle: 'glutes', height: 0.87, bottom: 0.05, right: 18, clear: 0.8 },
  home: { move: 'pushup', load: 'none', muscle: 'chest', height: 0.47, bottom: 0.11, right: 12, clear: 0.97 },
};

/** Boneco escuro sobre a cor do cartão, com o músculo e a carga em branco. */
const onCard = (color: string, colors: Theme['colors']): Look => {
  const near = mix(color, colors.background, 0.86);
  const [far, arm, prop] = [0.62, 0.74, 0.45].map((k) => mix(color, colors.background, k));
  return { near, far, arm, prop, weight: colors.text, hole: colors.text, pin: near };
};

export type Rect = { x: number; y: number; width: number; height: number };

type CardProps = { sport: WorkoutModality; big: boolean; height: number; line: string; index: number; clock: SharedValue<number>; onPick: (from: Rect) => void };

function SportCard({ sport, big, height, line, index, clock, onPick }: CardProps) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const place = useRef<ComponentRef<typeof View>>(null);
  const { color } = modalities[sport];
  const { move, load, muscle, ...at } = DRAWINGS[sport];
  const box = moveBox(move);
  const tall = height * at.height;
  const wide = (tall * box.width) / box.height;
  const mark = height * (big ? 1.16 : 1.23);
  const size = Math.round(big ? Math.min(32, height * 0.16) : Math.min(25, height * 0.22));
  return (
    <Animated.View entering={reduce ? undefined : FadeInDown.duration(260).delay(index * STAGGER)}>
      <View ref={place} collapsable={false}>
        <Tap
          style={[styles.card, { height, backgroundColor: color }]}
          onPress={() => place.current?.measureInWindow((x, y, width, h) => onPick({ x, y, width, height: h }))}
          accessibilityLabel={`${modalityLabel(sport)}. ${line}`}>
          <View style={[styles.mark, { right: big ? -30 : -14, top: -height * 0.12 }]}>
            <Mark modality={sport} size={mark} />
          </View>
          <View style={[styles.figure, { right: at.right, bottom: height * at.bottom }]}>
            <MoveFigure move={move} load={load} muscle={muscle} color={colors.text} width={wide} height={tall} clock={clock} look={onCard(color, colors)} />
          </View>
          <View style={[styles.words, big ? styles.low : styles.middle]}>
            <Text style={[styles.name, { fontSize: size, lineHeight: size * 1.2 }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {modalityLabel(sport)}
            </Text>
            {/* Vazia enquanto carrega: o nome não muda de lugar quando ela chega. */}
            <Text style={[styles.line, { marginRight: wide * at.clear + at.right }]} numberOfLines={2} maxFontSizeMultiplier={1.2}>
              {line || ' '}
            </Text>
          </View>
        </Tap>
      </View>
    </Animated.View>
  );
}

/** A porta da aba Treinos: os quatro tipos em cartões, com o mais treinado grande, em cima. */
export function SportPage({ onPick }: { onPick: (sport: WorkoutModality, from: Rect) => void }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace(false);
  const { height } = useWindowDimensions();
  const { user } = useAuth();
  const uid = user?.uid;
  const activities = useMyActivities(uid);
  const plans = useMyPlans(uid);
  const { run } = useRun(uid ?? NO_ACCOUNT);
  const last = useSport();
  const clock = useMoveClock(useIsFocused());
  const [now, setNow] = useState(() => new Date());
  const [open, setOpen] = useState<WorkoutModality[]>([]);

  // A aba fica aberta de um dia para o outro: ao voltar, a data precisa ser a de hoje.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setNow(new Date());
      if (uid) {
        Promise.all(SPORTS.map(async (s) => ((await openWorkout(uid, s)) ? s : null))).then((found) => alive && setOpen(found.filter((s) => s !== null)));
      }
      return () => {
        alive = false;
      };
    }, [uid]),
  );

  const done = activities.status === 'ready' ? activities.value : [];
  const mine = plans.status === 'ready' ? plans.value : [];
  // Sem as fichas ou os treinos na mão, convidar a montar a primeira ficha seria mentira.
  const known = activities.status === 'ready' && plans.status === 'ready';
  const lineOf = (s: WorkoutModality) => {
    const going = s === 'run' ? run?.session.endedAt === null : open.includes(s);
    return known || going ? sportLine(s, mine, done, now, going) : '';
  };

  // Os quatro cabem na tela sem rolar; em telas baixas, param de encolher e a página rola.
  const room = height - insets.top - TOP - HEAD - GAP * 3 - bottom;
  const small = Math.min(MAX_CARD, Math.max(MIN_CARD, Math.floor(room / (3 + BIG))));

  return (
    <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={[styles.page, { paddingBottom: bottom }]}>
      <View style={styles.head}>
        <Text style={styles.date} maxFontSizeMultiplier={1.2}>
          {formatLongDay(now)}
        </Text>
        <Text style={styles.question} accessibilityRole="header" maxFontSizeMultiplier={1.2}>
          Qual é o treino?
        </Text>
      </View>
      {sportOrder(done, now, last).map((s, i) => (
        <SportCard key={s} sport={s} big={i === 0} height={i === 0 ? Math.round(small * BIG) : small} line={lineOf(s)} index={i} clock={clock} onPick={(from) => onPick(s, from)} />
      ))}
    </ScrollView>
  );
}

/** O cartão tocado cresce até tomar a tela, e a cor dele se desfaz sobre a tela do tipo, que já está pronta embaixo. */
export function Bloom({ color, from, onEnd }: { color: string; from: Rect; onEnd: () => void }) {
  const styles = useStyles();
  const { width, height } = useWindowDimensions();
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(
      withTiming(1, { duration: TIME.swap, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(onEnd);
      }),
    );
  }, [onEnd, p]);
  const grow = useAnimatedStyle(() => {
    // Cresce, freando, até pouco depois da metade do tempo. No resto, a cor se desfaz.
    const k = 1 - (1 - Math.min(1, p.get() / 0.6)) ** 3;
    return {
      left: from.x * (1 - k),
      top: from.y * (1 - k),
      width: from.width + (width - from.width) * k,
      height: from.height + (height - from.height) * k,
      borderRadius: RADIUS * (1 - k),
      opacity: Math.min(1, (1 - p.get()) * 2),
    };
  });
  return <Animated.View style={[styles.bloom, { backgroundColor: color }, grow]} />;
}

const useStyles = themed(({ colors }) => ({
  page: { paddingTop: TOP, paddingHorizontal: SIDE, gap: GAP, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  /** A folga até o primeiro cartão já conta o espaço entre eles. */
  head: { minHeight: HEAD - GAP, gap: 2 },
  date: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  question: { fontFamily: fonts.title, fontSize: 31, lineHeight: 38, letterSpacing: -0.3, color: colors.text },
  card: { borderRadius: RADIUS, overflow: 'hidden', boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.4)' },
  mark: { position: 'absolute' },
  figure: { position: 'absolute' },
  words: { position: 'absolute', left: 20, right: 0, gap: 4 },
  low: { bottom: 18 },
  middle: { top: 0, bottom: 0, justifyContent: 'center' },
  name: { fontFamily: fonts.title, letterSpacing: -0.3, color: colors.onColor },
  line: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.onColor, opacity: 0.86 },
  bloom: { position: 'absolute', pointerEvents: 'none' },
}));
