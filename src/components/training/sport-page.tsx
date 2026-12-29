import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ClearEdge } from '@/components/apple-bar';
import { Mark } from '@/components/neon/folder';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { modalityLabel } from '@/components/profile/modality-picker';
import { Tap } from '@/components/tap';
import { MoveFigure, useMoveClock, type MoveClock } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { formatLongDay } from '@/lib/format';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { fonts, STAGGER, themed, TIME, useTheme, type PlanModality } from '@/theme';
import { useRunning } from '@/workouts/live-store';
import { MORE_SPORTS } from '@/workouts/more-sports';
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
const [MIN_CARD, MAX_CARD] = [76, 132];
/** O botão Mais esportes, embaixo dos quatro. */
const MORE = 62;
const SAMPLES = ['futebol', 'natacao', 'muay-thai'] as const;

/**
 * O manequim de cada tipo, pelo exercício do catálogo. O lado do quadro e a distância de baixo são partes da altura do cartão.
 * `clear` é a parte da largura dele em que o texto não entra.
 */
type Drawing = { id: string; size: number; bottom: number; right: number; clear: number };
const DRAWINGS: Record<PlanModality, Drawing> = {
  gym: { id: 'remada-curvada', size: 0.92, bottom: 0, right: -14, clear: 0.76 },
  run: { id: 'corrida', size: 0.98, bottom: 0, right: 4, clear: 0.72 },
  crossfit: { id: 'kettlebell-swing', size: 0.98, bottom: 0, right: 4, clear: 0.72 },
  home: { id: 'flexao', size: 1.3, bottom: -0.16, right: 4, clear: 0.98 },
};

export type Rect = { x: number; y: number; width: number; height: number };

type CardProps = { sport: PlanModality; big: boolean; height: number; line: string; index: number; still: boolean; clock: MoveClock; onPick: (from: Rect) => void };

function SportCard({ sport, big, height, line, index, still, clock, onPick }: CardProps) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const place = useRef<ComponentRef<typeof View>>(null);
  const { color } = modalities[sport];
  const at = DRAWINGS[sport];
  const wide = height * at.size;
  const mark = height * (big ? 1.16 : 1.23);
  const size = Math.round(big ? Math.min(32, height * 0.16) : Math.min(25, height * 0.22));
  return (
    <Animated.View entering={reduce || still ? undefined : FadeInDown.duration(260).delay(index * STAGGER)}>
      <View ref={place} collapsable={false}>
        <Tap
          style={[styles.card, { height, backgroundColor: color }]}
          onPress={() => place.current?.measureInWindow((x, y, width, h) => onPick({ x, y, width, height: h }))}
          accessibilityLabel={`${modalityLabel(sport)}. ${line}`}>
          <View style={[styles.mark, { right: big ? -30 : -14, top: -height * 0.12 }]}>
            <Mark modality={sport} size={mark} />
          </View>
          <View style={[styles.figure, { right: at.right, bottom: height * at.bottom }]}>
            <MoveFigure id={at.id} color={color} size={wide} clock={clock} />
          </View>
          <View style={[styles.words, big ? styles.high : styles.middle]}>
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

/** A porta da aba Treinos: os quatro tipos em cartões, com o mais treinado grande, em cima, e o caminho para os outros esportes. `waiting`: está por baixo da tela de um tipo, com os bonecos parados. */
export function SportPage({ onPick, waiting = false }: { onPick: (sport: PlanModality, from: Rect) => void; waiting?: boolean }) {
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
  const focused = useIsFocused();
  // Montada por baixo, a página já aparece pronta para quem puxa a tela.
  const [still] = useState(waiting);
  const clock = useMoveClock(focused && !waiting);
  const [now, setNow] = useState(() => new Date());
  const [open, setOpen] = useState<PlanModality[]>([]);
  const live = useRunning();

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
  const lineOf = (s: PlanModality) => {
    const going = s === 'run' ? run?.session.endedAt === null : s === 'gym' ? live !== null : open.includes(s);
    return known || going ? sportLine(s, mine, done, now, going) : '';
  };

  // Os quatro cabem na tela sem rolar; em telas baixas, param de encolher e a página rola.
  const room = height - insets.top - TOP - HEAD - GAP * 4 - MORE - bottom;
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
        <SportCard key={s} sport={s} big={i === 0} height={i === 0 ? Math.round(small * BIG) : small} line={lineOf(s)} index={i} still={still} clock={clock} onPick={(from) => onPick(s, from)} />
      ))}
      <MoreSports still={still} />
      <ClearEdge />
    </ScrollView>
  );
}

/** Os outros esportes, em uma página só deles. */
function MoreSports({ still }: { still: boolean }) {
  const { colors, sports } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  return (
    <Animated.View entering={reduce || still ? undefined : FadeInDown.duration(260).delay(SPORTS.length * STAGGER)}>
      <Tap style={styles.more} onPress={() => router.push('/mais-esportes')}>
        <View style={styles.balls} aria-hidden>
          {SAMPLES.map((id) => (
            <View key={id} style={[styles.ball, { backgroundColor: sports[id] }]}>
              <MaterialCommunityIcons name={MORE_SPORTS[id].icon} size={19} color={colors.onColor} />
            </View>
          ))}
        </View>
        <Text style={styles.moreText} numberOfLines={1} maxFontSizeMultiplier={1.2}>
          Mais esportes
        </Text>
        <MaterialCommunityIcons name="chevron-right" size={26} color={colors.textSecondary} />
      </Tap>
    </Animated.View>
  );
}

type BloomProps = {
  color: string;
  from: Rect;
  /** A tela do tipo já está montada embaixo. */
  ready: boolean;
  /** Já dá para montar a tela do tipo. */
  onStart: () => void;
  onEnd: () => void;
};

/**
 * O cartão tocado cresce até tomar a tela, e a cor dele se desfaz sobre a tela do tipo. Ele começa antes de ela ser montada:
 * em celular lento, o toque responde na hora e a cor cobre a espera. Cresce por escala, porque mudar `width` e `height` a cada
 * quadro faria o Android calcular a tela inteira de novo.
 */
export function Bloom({ color, from, ready, onStart, onEnd }: BloomProps) {
  const styles = useStyles();
  const { width, height } = useWindowDimensions();
  const grown = useSharedValue(0);
  const faded = useSharedValue(0);
  const born = useRef(0);
  useEffect(() => {
    born.current = Date.now();
    grown.set(withTiming(1, { duration: TIME.swap * 0.6, easing: Easing.out(Easing.cubic) }));
    const frame = requestAnimationFrame(onStart);
    return () => cancelAnimationFrame(frame);
  }, [grown, onStart]);
  useEffect(() => {
    if (!ready) return;
    // Um quadro depois, a tela do tipo já está desenhada. No celular rápido, a cor ainda espera o meio do crescimento.
    requestAnimationFrame(() => {
      const wait = Math.max(0, TIME.swap / 2 - (Date.now() - born.current));
      faded.set(
        withDelay(
          wait,
          withTiming(1, { duration: TIME.swap / 2, easing: Easing.linear }, (finished) => {
            if (finished) scheduleOnRN(onEnd);
          }),
        ),
      );
    });
  }, [faded, onEnd, ready]);
  const style = useAnimatedStyle(() => {
    const k = grown.get();
    const scaleX = 1 + (width / from.width - 1) * k;
    const scaleY = 1 + (height / from.height - 1) * k;
    return {
      borderRadius: (RADIUS * (1 - k)) / Math.sqrt(scaleX * scaleY),
      opacity: 1 - faded.get(),
      transform: [{ translateX: (width / 2 - from.x - from.width / 2) * k }, { translateY: (height / 2 - from.y - from.height / 2) * k }, { scaleX }, { scaleY }],
    };
  });
  return <Animated.View style={[styles.bloom, { left: from.x, top: from.y, width: from.width, height: from.height, backgroundColor: color }, style]} />;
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
  /** No cartão grande o nome fica em cima: embaixo passam as anilhas e os pés do manequim. */
  high: { top: 18 },
  middle: { top: 0, bottom: 0, justifyContent: 'center' },
  name: { fontFamily: fonts.title, letterSpacing: -0.3, color: colors.onColor },
  line: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.onColor, opacity: 0.86 },
  more: {
    height: MORE, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, borderRadius: RADIUS, borderWidth: 1, borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  balls: { flexDirection: 'row', paddingRight: 9 },
  ball: { width: 36, height: 36, marginRight: -9, borderRadius: 18, borderWidth: 2, borderColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  moreText: { flex: 1, fontFamily: fonts.title, fontSize: 20, letterSpacing: -0.3, color: colors.text },
  bloom: { position: 'absolute', pointerEvents: 'none' },
}));
