import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { fonts, GLIDE, mix, SHUT, SPRING, themed, TIME, useTheme } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { heaviest, lastSets } from '@/workouts/live';
import { exerciseText, type Plan, type PlanExercise } from '@/workouts/plans';
import { MODALITY_ICON } from './activity-row';
import { MoveFigure, useMoveClock } from './move-figure';

const [WIDTH, HEIGHT] = [122, 188];
/** Intervalo entre um papel e outro, saindo e voltando. */
const PAPER_MS = 65;
const PAPER_BACK_MS = 40;
/** Linhas de caderno. */
const LINES = Array.from({ length: 8 }, (_, i) => `M0 ${24 + i * 21}H${WIDTH}`).join('');

/** Os papéis encolhem junto com a pasta. */
const scaleOf = (width: number) => Math.min(1, width / 338);

/** O lugar de um papel no leque aberto, a partir do centro da pasta. `place` é 0 no meio, negativo à esquerda. */
const fanned = (place: number, scale: number) => ({ x: place * 119 * scale, y: place * place * 24, turn: place * 6 });

/** O que vai no canto do papel: a maior carga da última vez, só na musculação. */
const loadText = (history: Activity[], name: string) => {
  const best = heaviest(lastSets(history, name));
  return best && best.kg > 0 ? `${best.kg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg` : '';
};

type PaperProps = {
  plan: Plan;
  exercise: PlanExercise;
  number: number;
  /** Lugar no leque: 0 no meio, negativo à esquerda. */
  place: number;
  /** Quantos papéis saem. */
  many: number;
  history: Activity[];
  open: SharedValue<number>;
  width: number;
  clock: SharedValue<number>;
  /** O número do papel debaixo do dedo; -1 quando não há nenhum. */
  finger?: SharedValue<number>;
};

function Paper({ plan, exercise, number, place, many, history, open, width, clock, finger }: PaperProps) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const { color } = modalities[plan.modality];
  const known = findExercise(plan.modality === 'run' ? 'Corrida' : exercise.name);
  const scale = scaleOf(width);
  const spot = fanned(place, scale);
  // Saem um depois do outro, com balanço. Voltam na ordem contrária, sem balanço: o de cima entra primeiro.
  const out = useSharedValue(0);
  useAnimatedReaction(
    () => open.get(),
    (to, before) => {
      if (to === before) return;
      if (reduce) out.set(to);
      else out.set(to === 1 ? withDelay(number * PAPER_MS, withSpring(1, GLIDE)) : withDelay((many - 1 - number) * PAPER_BACK_MS, withSpring(0, SHUT)));
    },
    [many, number, reduce],
  );
  // Debaixo do dedo, o papel se solta do leque: sobe, endireita e cresce, na frente dos outros.
  const pull = useSharedValue(0);
  useAnimatedReaction(
    () => finger?.get() === number,
    (on, before) => {
      if (on !== before && !reduce) pull.set(on ? withTiming(1, { duration: TIME.touch }) : withSpring(0, SPRING));
    },
    [finger, number, reduce],
  );
  const fan = useAnimatedStyle(() => {
    const p = out.get();
    const up = pull.get();
    return {
      zIndex: up > 0.01 ? 1 : 0,
      transform: [
        { translateX: spot.x * p },
        { translateY: (1 - p) * 182 + spot.y * p - 12 * up },
        { rotate: `${spot.turn * p * (1 - 0.7 * up)}deg` },
        { scale: scale * (0.8 + 0.2 * p) * (1 + 0.05 * up) },
      ],
    };
  });
  const ink = mix(color, colors.ink, 0.3);
  const load = plan.modality === 'gym' ? loadText(history, exercise.name) : '';
  return (
    <Animated.View style={[styles.paper, { left: (width - WIDTH) / 2 }, fan]}>
      <Svg width={WIDTH} height={HEIGHT} style={StyleSheet.absoluteFill}>
        <Path d={LINES} stroke={mix(color, '#ffffff', 0.86)} strokeWidth={1.2} />
      </Svg>
      <Text style={[styles.number, { color: ink }]} maxFontSizeMultiplier={1}>
        {number + 1}
      </Text>
      {/* Só no papel que abre. */}
      {finger && <MaterialCommunityIcons name="chart-line-variant" size={15} color={ink} style={styles.chart} />}
      <View style={styles.figure}>
        {known ? (
          <MoveFigure id={known.id} color={color} size={118} clock={clock} />
        ) : (
          <MaterialCommunityIcons name={MODALITY_ICON[plan.modality]} size={46} color={ink} />
        )}
      </View>
      {/* Palavra comprida, como Desenvolvimento, encolhe em vez de quebrar no meio. */}
      <Text style={[styles.name, exercise.name.split(' ').some((w) => w.length > 13) && styles.long]} numberOfLines={2} maxFontSizeMultiplier={1}>
        {exercise.name}
      </Text>
      <View style={styles.bottom}>
        <Text style={styles.sets} maxFontSizeMultiplier={1} numberOfLines={1}>
          {exerciseText(plan.modality, exercise).replace(/ repetiç(ão|ões)$/, ' reps')}
        </Text>
        <Text style={[styles.load, { color: ink }]} maxFontSizeMultiplier={1}>
          {load}
        </Text>
      </View>
    </Animated.View>
  );
}

/** `open` é o destino: 1 fora, 0 dentro. Cada papel tem o próprio movimento. `finger` vem de quem usa `PaperTouch`. */
type Props = { plan: Plan; history: Activity[]; open: SharedValue<number>; width: number; finger?: SharedValue<number> };

/** Depois de quanto tempo todos já entraram, e a frente pode fechar por cima. */
export const PAPERS_IN_MS = 190;

/** Quanto os papéis passam do alto da pasta. */
export const PAPERS_ABOVE = 160;

/** Os três primeiros exercícios da ficha, cada um com o seu lugar no leque. */
const inFan = (plan: Plan) => plan.exercises.slice(0, 3).map((exercise, number, all) => ({ exercise, number, place: number - (all.length - 1) / 2, many: all.length }));

/** Os primeiros exercícios da ficha, em folhas de caderno que saem em leque de dentro da pasta. Vão como filhos de `Folder`. */
export function Papers({ plan, ...shared }: Props) {
  const clock = useMoveClock();
  return inFan(plan).map((paper) => <Paper key={`${paper.number}-${paper.exercise.name}`} plan={plan} clock={clock} {...paper} {...shared} />);
}

type TouchProps = { plan: Plan; width: number; /** Onde os papéis começam, no pai. */ top: number; finger: SharedValue<number>; onOpen: (exercise: PlanExercise) => void };

/**
 * Onde se toca em cada papel do leque aberto. Fica por cima da pasta, e não dentro dela: os papéis passam da borda, e lá o toque
 * não chegaria em todo celular nem no leitor de tela. No vão entre um papel e outro, vale a pasta.
 */
export function PaperTouch({ plan, width, top, finger, onOpen }: TouchProps) {
  const styles = useStyles();
  const scale = scaleOf(width);
  return (
    <View style={[styles.reach, { top, width }]}>
      {inFan(plan).map(({ exercise, number, place }) => {
        const { x, y, turn } = fanned(place, scale);
        return (
          <Pressable
            key={`${number}-${exercise.name}`}
            style={[styles.touch, { left: (width - WIDTH) / 2, transform: [{ translateX: x }, { translateY: y }, { rotate: `${turn}deg` }, { scale }] }]}
            onPressIn={() => finger.set(number)}
            onPressOut={() => finger.set(-1)}
            onPress={() => {
              haptic.tap();
              onOpen(exercise);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${exercise.name}. Ver como se faz e a sua evolução`}
          />
        );
      })}
    </View>
  );
}

const useStyles = themed(({ colors, shadow }) => ({
  paper: {
    position: 'absolute', top: -PAPERS_ABOVE, width: WIDTH, height: HEIGHT, borderRadius: 14, backgroundColor: '#ffffff', overflow: 'hidden', paddingHorizontal: 11,
    boxShadow: `0 8px 26px ${shadow(0.4)}`,
  },
  /** Alta o bastante para os papéis das pontas, que ficam mais baixos. */
  reach: { position: 'absolute', left: 0, height: HEIGHT + 30, pointerEvents: 'box-none' },
  touch: { position: 'absolute', top: 0, width: WIDTH, height: HEIGHT },
  chart: { position: 'absolute', right: 10, top: 9 },
  number: { position: 'absolute', left: 11, top: 7, fontFamily: fonts.title, fontSize: 15, lineHeight: 20 },
  figure: { height: 114, marginTop: 16, alignItems: 'center', justifyContent: 'center' },
  name: { height: 30, fontFamily: fonts.titleMedium, fontSize: 12.5, lineHeight: 15, letterSpacing: -0.2, color: colors.ink },
  long: { fontSize: 11, letterSpacing: -0.3 },
  bottom: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 2 },
  sets: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: '#5b5570' },
  load: { fontFamily: fonts.title, fontSize: 14 },
}));
