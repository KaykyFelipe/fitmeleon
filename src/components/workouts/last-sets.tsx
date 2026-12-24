import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInUp, type SharedValue } from 'react-native-reanimated';

import { Holdable } from '@/components/hold/holdable';
import type { Done, Opened } from '@/components/hold/menu';
import type { IconName } from '@/components/onboarding/controls';
import { Tap } from '@/components/tap';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { fonts, mix, STAGGER, themed, useTheme } from '@/theme';
import { seriesAt } from '@/workouts/combos';
import { count, relativeDay } from '@/workouts/describe';
import { lastTime } from '@/workouts/live';
import { dropText, type PlanExercise } from '@/workouts/plans';
import { Thumb } from './exercise-picker';

/** Os papéis saem primeiro; depois os cartões descem de dentro da pasta. */
const AFTER_PAPERS = 300;

/** `combo` diz com quem ele se faz junto: "Bi-set com rosca direta". */
type Props = { exercise: PlanExercise; combo: string | null; index: number; history: Activity[]; now: Date; color: string; clock: SharedValue<number>; onOpen: () => void; menu: (opened: Opened, done: Done) => ReactNode };

/** Um exercício da ficha com cada série da última vez. Segurar solta ele da lista e abre as opções. */
export function LastSets({ index, onOpen, menu, ...props }: Props) {
  const reduce = useReduceMotion();
  return (
    <Animated.View entering={reduce ? undefined : FadeInUp.duration(260).delay(AFTER_PAPERS + Math.min(index, 5) * STAGGER)}>
      <Holdable radius={26} preview={() => <Sets {...props} />} menu={menu}>
        {(row) => (
          <Tap onPress={row.tapped(onOpen)} accessibilityHint="Segure para ver as opções">
            <Sets {...props} />
          </Tap>
        )}
      </Holdable>
    </Animated.View>
  );
}

/** A carga em cima, as repetições embaixo. */
function Sets({ exercise, combo, history, now, color, clock }: Omit<Props, 'index' | 'onOpen' | 'menu'>) {
  const { colors, lift } = useTheme();
  const styles = useStyles();
  const last = lastTime(history, exercise.name);
  const plan = `${count(exercise.sets, 'série', 'séries')} de ${exercise.reps}`;
  const soft = mix(color, colors.background, 0.82);
  const loaded = last?.sets.some((s) => s.kg > 0);
  const light = lift(color, 0.45);
  const drop = dropText(exercise);
  const load = (kg: number) => (kg > 0 ? kg.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '–');
  return (
    <View style={[styles.card, { borderColor: mix(color, colors.background, 0.72) }]}>
      <View style={styles.top}>
        <Thumb name={exercise.name} color={color} clock={clock} />
        <View style={styles.flex}>
          <Text style={styles.name} numberOfLines={2}>
            {exercise.name}
          </Text>
          <Text style={styles.text}>{last ? `${plan} · Última vez: ${relativeDay(last.at, now).toLowerCase()}` : `${plan} · Primeira vez`}</Text>
          {combo && <Note icon="link-variant" text={combo} color={light} />}
          {drop && <Note icon="arrow-down-bold" text={drop} color={light} />}
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
      </View>
      {last && (
        <View style={styles.sets}>
          {last.sets.map((s, i) => (
            <View
              key={i} style={[styles.set, { backgroundColor: soft }]} accessible
              accessibilityLabel={`Série ${seriesAt(last.sets, i).series + 1}${s.drop ? ', drop-set' : ''}: ${s.kg > 0 ? `${load(s.kg)} quilos, ` : ''}${count(s.reps, 'repetição', 'repetições')}`}>
              {loaded && (
                <Text style={styles.load} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                  {load(s.kg)}
                  {s.kg > 0 && <Text style={styles.unit}> kg</Text>}
                </Text>
              )}
              <View style={styles.line}>
                {s.drop && <MaterialCommunityIcons name="arrow-down-bold" size={14} color={light} />}
                <Text style={loaded ? styles.reps : styles.load} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                  {loaded ? `× ${s.reps}` : `${s.reps} reps`}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const Note = ({ icon, text, color }: { icon: IconName; text: string; color: string }) => {
  const styles = useStyles();
  return (
    <View style={styles.note}>
      <MaterialCommunityIcons name={icon} size={15} color={color} />
      <Text style={[styles.text, styles.noteText, { color }]}>{text}</Text>
    </View>
  );
};

const useStyles = themed(({ colors }) => ({
  card: { borderRadius: 26, borderWidth: 1.5, backgroundColor: colors.panel, padding: 10, gap: 8 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1, gap: 1 },
  name: { fontFamily: fonts.title, fontSize: 18, lineHeight: 23, letterSpacing: -0.3, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  note: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  noteText: { flex: 1, fontFamily: fonts.bodyMedium },
  line: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  sets: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  /** Quatro por linha; com mais séries, a linha de baixo continua no mesmo tamanho. */
  set: { flexBasis: '21%', flexGrow: 1, maxWidth: '23.5%', minHeight: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingVertical: 5 },
  load: { fontFamily: fonts.title, fontSize: 16, lineHeight: 20, color: colors.text },
  unit: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.lilac },
  reps: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.lilac },
}));
