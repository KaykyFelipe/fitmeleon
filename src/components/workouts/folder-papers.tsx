import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { fonts, GLIDE, mix, themed, useTheme } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { heaviest, lastSets } from '@/workouts/live';
import { exerciseText, type Plan, type PlanExercise } from '@/workouts/plans';
import { MODALITY_ICON } from './activity-row';
import { MoveFigure } from './move-figure';

const [WIDTH, HEIGHT] = [122, 188];
/** Linhas de caderno. */
const LINES = Array.from({ length: 8 }, (_, i) => `M0 ${24 + i * 21}H${WIDTH}`).join('');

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
  history: Activity[];
  open: SharedValue<number>;
  width: number;
  clock: SharedValue<number>;
};

function Paper({ plan, exercise, number, place, history, open, width, clock }: PaperProps) {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  const { color } = modalities[plan.modality];
  const known = findExercise(plan.modality === 'run' ? 'Corrida' : exercise.name);
  const scale = Math.min(1, width / 338);
  // Os papéis saem quando a frente passa da metade, abrindo ou fechando, cada um um pouco depois do outro.
  const out = useSharedValue(reduce ? 1 : 0);
  useAnimatedReaction(
    () => (open.get() > 0.45 ? 1 : 0),
    (to, before) => {
      if (to !== before) out.set(reduce ? to : withDelay(number * 75, withSpring(to, GLIDE)));
    },
    [number, reduce],
  );
  const fan = useAnimatedStyle(() => {
    const p = out.get();
    return {
      transform: [
        { translateX: place * 119 * scale * p },
        { translateY: (1 - p) * 176 + place * place * 24 * p },
        { rotate: `${place * 6 * p}deg` },
        { scale: scale * (0.8 + 0.2 * p) },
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
      <View style={styles.figure}>
        {known ? (
          <MoveFigure move={known.move} load={known.load} muscle={known.primary} color={color} width={106} height={104} clock={clock} paper />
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

type Props = { plan: Plan; history: Activity[]; open: SharedValue<number>; width: number; clock: SharedValue<number> };

/** Quanto os papéis passam do alto da pasta. */
export const PAPERS_ABOVE = 160;

/** Os três primeiros exercícios da ficha, em folhas de caderno que saem em leque de dentro da pasta. Vão como filhos de `Folder`. */
export function Papers({ plan, ...shared }: Props) {
  const shown = plan.exercises.slice(0, 3);
  return shown.map((e, i) => <Paper key={`${i}-${e.name}`} plan={plan} exercise={e} number={i} place={i - (shown.length - 1) / 2} {...shared} />);
}

const useStyles = themed(({ colors, shadow }) => ({
  paper: {
    position: 'absolute', top: -PAPERS_ABOVE, width: WIDTH, height: HEIGHT, borderRadius: 14, backgroundColor: '#ffffff', overflow: 'hidden', paddingHorizontal: 11,
    boxShadow: `0 8px 26px ${shadow(0.4)}`,
  },
  number: { position: 'absolute', left: 11, top: 7, fontFamily: fonts.title, fontSize: 15, lineHeight: 20 },
  figure: { height: 114, marginTop: 16, alignItems: 'center', justifyContent: 'center' },
  name: { height: 30, fontFamily: fonts.titleMedium, fontSize: 12.5, lineHeight: 15, letterSpacing: -0.2, color: colors.ink },
  long: { fontSize: 11, letterSpacing: -0.3 },
  bottom: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 2 },
  sets: { fontFamily: fonts.bodySemiBold, fontSize: 12, color: '#5b5570' },
  load: { fontFamily: fonts.title, fontSize: 14 },
}));
