import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cta, type IconName } from '@/components/onboarding/controls';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { colors, fonts, MIN_TOUCH } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { kg as kgText } from '@/workouts/describe';
import { clockText, elapsedMs, heaviest, lastSets, MAX_KG, MAX_REPS, MAX_SETS, type LiveSession } from '@/workouts/live';
import { openExercise } from '@/workouts/open-exercise';
import { MoveFigure } from '../move-figure';
import { Dial } from './dial';
import { LoadArt } from './load-art';

const number = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
/** Um número a cada 10 kg na régua de 2,5; nas mais finas, a cada 5 kg ou menos. */
const major = (step: number) => (step === 2.5 ? 4 : step === 0.01 ? 100 : 5 / step);

/** O tempo de treino, com o botão de pausar ao lado. */
function Clock({ session, onPause }: { session: LiveSession; onPause: () => void }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const text = clockText(elapsedMs(session, now));
  return (
    <View style={styles.time}>
      <Text style={styles.clock} accessibilityRole="timer" accessibilityLabel={`Tempo de treino: ${text}`}>
        {text}
      </Text>
      <RoundButton icon="pause" label="Pausar treino" onPress={onPause} />
    </View>
  );
}

function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.round, pressed && styles.pressed]} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <MaterialCommunityIcons name={icon} size={20} color={colors.text} />
    </Pressable>
  );
}

function SmallButton({ icon, label, spoken, onPress, disabled }: { icon: IconName; label: string; spoken: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable style={[styles.small, disabled && styles.off]} onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={spoken}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.textSecondary} />
      <Text style={styles.smallText}>{label}</Text>
    </Pressable>
  );
}

type Props = {
  session: LiveSession;
  history: Activity[];
  color: string;
  clock: SharedValue<number>;
  onClose: (set: { kg: number; reps: number }) => void;
  onUndo: () => void;
  onList: () => void;
  onPause: () => void;
  onSkip: () => void;
  /** O "X": pergunta se é para pausar, terminar ou cancelar. */
  onStop: () => void;
};

/** Um exercício por vez. Use `key` com a posição e o nome dele: as réguas começam no que está guardado para o exercício. */
export function LiveSet({ session, history, color, clock, onClose, onUndo, onList, onPause, onSkip, onStop }: Props) {
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const item = session.items[session.at];
  const [kg, setKg] = useState(item.kg);
  const [reps, setReps] = useState(item.reps);

  const exercise = findExercise(item.name);
  const best = heaviest(lastSets(history, item.name));
  // Em tela baixa, o boneco encolhe para as séries caberem sem rolar.
  const stage = Math.min(210, Math.max(84, (height - insets.top - insets.bottom - 430) * 0.5));
  const made = item.done.length;

  return (
    <View style={styles.screen}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <View style={styles.bar}>
          <RoundButton icon="close" label="Parar o treino" onPress={onStop} />
          <Clock session={session} onPause={onPause} />
          <RoundButton icon="chart-line" label={`Evolução e como se faz: ${item.name}`} onPress={() => openExercise(item.name)} />
        </View>
        <View style={styles.segments} accessible accessibilityLabel={`Exercício ${session.at + 1} de ${session.items.length}`}>
          {session.items.map((x, i) => (
            <View key={i} style={styles.segment}>
              <Animated.View
                style={[
                  styles.fill,
                  { backgroundColor: color, width: `${Math.min(100, (x.done.length / x.target) * 100)}%`, transitionProperty: 'width', transitionDuration: 500 },
                ]}
              />
            </View>
          ))}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.stage, { height: stage }]}>
          {exercise ? (
            <MoveFigure
              move={exercise.move} load={exercise.load} muscle={exercise.primary} color={color} width={Math.min(300, width - 32)} height={stage} clock={clock}
            />
          ) : (
            <MaterialCommunityIcons name="dumbbell" size={72} color={colors.cardBorder} />
          )}
        </View>

        <View>
          <Text style={styles.name} accessibilityRole="header">
            {item.name}
          </Text>
          <Text style={styles.last}>
            {best ? `Última vez: ${best.kg > 0 ? `${kgText(best.kg)} × ${best.reps}` : `${best.reps} repetições`}` : 'Primeira vez neste exercício'}
          </Text>
        </View>

        <View style={styles.sets}>
          {Array.from({ length: Math.max(item.target, made) }, (_, i) => {
            const set = item.done[i];
            return set ? (
              <Animated.View
                key={`feita-${i}`}
                entering={reduce ? undefined : ZoomIn.springify().damping(12)}
                style={[styles.set, { backgroundColor: color, borderColor: color }]}
                accessible
                accessibilityLabel={`Série ${i + 1} feita: ${set.kg > 0 ? `${number(set.kg)} quilos, ` : ''}${set.reps} repetições`}>
                <Text style={[styles.setText, styles.onColor]}>{set.kg > 0 ? `${number(set.kg)}×${set.reps}` : `${set.reps} rep.`}</Text>
              </Animated.View>
            ) : (
              <View key={i} style={[styles.set, i === made && { borderWidth: 2, borderColor: color }]}>
                <Text style={[styles.setText, i === made && styles.current]}>Série {i + 1}</Text>
              </View>
            );
          })}
        </View>

        <LoadArt equipment={exercise?.equipment} kg={kg} />
      </ScrollView>

      {/* Fora da rolagem: as réguas ficam à mão mesmo num celular pequeno. */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {/* Fechada a série, as réguas param no número marcado. */}
        <View key={made} style={styles.dials}>
          <Dial label="Carga" unit="kg" min={0} max={MAX_KG} step={item.step} major={major(item.step)} value={kg} onChange={setKg} color={color} flex={1.35} />
          <Dial label="Repetições" unit="reps" min={1} max={MAX_REPS} step={1} major={5} value={reps} onChange={setReps} color={color} flex={1} />
        </View>

        <View style={styles.more}>
          <SmallButton icon="undo" label="Desfazer" spoken="Desfazer série" onPress={onUndo} disabled={made === 0} />
          <SmallButton icon="skip-next" label="Pular" spoken={`Pular ${item.name}`} onPress={onSkip} />
          <SmallButton icon="format-list-bulleted" label="Exercícios" spoken="Exercícios do treino" onPress={onList} />
        </View>
        <Cta label={made >= item.target ? 'Fechei uma série extra' : 'Fechei a série'} onPress={() => onClose({ kg, reps })} disabled={made >= MAX_SETS} color={color} />
      </View>
    </View>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { ...column, paddingHorizontal: 16, gap: 12, paddingBottom: 4 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  /** A folga da esquerda tem o tamanho do botão: o tempo fica no centro da tela. */
  time: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: MIN_TOUCH + 8 },
  clock: { fontFamily: fonts.title, fontSize: 20, color: colors.text, fontVariant: ['tabular-nums'] },
  round: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: 22, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  segments: { flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.cardBorder, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3 },
  content: { ...column, flexGrow: 1, paddingHorizontal: 16, paddingVertical: 8, gap: 10, justifyContent: 'space-evenly' },
  stage: { alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: fonts.title, fontSize: 24, color: colors.text, textAlign: 'center' },
  last: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
  sets: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  set: {
    minWidth: 64, height: 42, paddingHorizontal: 9, borderRadius: 14, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center',
  },
  setText: { fontFamily: fonts.titleMedium, fontSize: 13, color: colors.textSecondary },
  onColor: { color: colors.onColor },
  current: { color: colors.text },
  dials: { flexDirection: 'row', gap: 14 },
  more: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
  small: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: MIN_TOUCH, paddingHorizontal: 8 },
  smallText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  off: { opacity: 0.35 },
  footer: { ...column, paddingHorizontal: 16, gap: 10 },
});
