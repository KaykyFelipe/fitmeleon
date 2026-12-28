import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { TextButton } from '@/components/onboarding/controls';
import { Capsule } from '@/components/capsule';
import { BehindGlass, newTarget } from '@/components/glass';
import { Pressable } from '@/components/pressable';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { fonts, MIN_TOUCH, themed } from '@/theme';
import { CARDIO_MINUTES, minutesText } from '@/workouts/cardio';
import { countSeries } from '@/workouts/combos';
import { comboText, count } from '@/workouts/describe';
import { addItems, addRow, canRemoveRow, lastWorkout, MAX_SETS, nextIndex, nudgeCardio, removeItem, removeRow, repeatWorkout, setCardioGoal, start, type LiveSession } from '@/workouts/live';
import { IconButton } from '../fields';
import { AddPill, PILL_ROOM } from '../picker/add-pill';
import { ExercisePicker } from '../picker/picker';
import { LastWorkoutCard, Thumb } from '../thumb';
import { MinutesSheet } from './minutes-sheet';

type Props = {
  session: LiveSession;
  history: Activity[];
  /** Tem um registro à mão começado e não salvo. */
  formDraft: boolean;
  color: string;
  apply: (change: (s: LiveSession) => LiveSession) => void;
  onCancel: () => void;
};

/** Montagem do treino sem ficha, antes de o relógio começar. */
export function ExerciseList({ session, history, formDraft, color, apply, onCancel }: Props) {
  const styles = useStyles();
  const card = useCard();
  const reduce = useReduceMotion();

  const { items } = session;
  const open = nextIndex(session) !== null;
  const last = items.length === 0 ? lastWorkout(history) : null;

  const [adding, setAdding] = useState(false);
  /** O cardio com a roda do tempo aberta. */
  const [timing, setTiming] = useState<number | null>(null);
  const timed = timing === null ? undefined : items[timing];
  const [behind] = useState(newTarget);

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Treino ao vivo" fallback="/treinos" right={<Capsule label="Começar" onPress={() => apply((s) => start(s, Date.now()))} disabled={!open} color={color} />} />
      <BehindGlass target={behind}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {items.length === 0 && <Text style={card.text}>Escolha os exercícios de hoje. Depois é só marcar cada série, com a carga e as repetições.</Text>}

          {last && (
            <LastWorkoutCard title="Repetir o último treino" last={last} color={color} onPress={() => apply((s) => repeatWorkout(s, last, history))} />
          )}

          {items.map((item, i) => (
            <Animated.View
              key={`${i}-${item.name}`}
              entering={reduce ? undefined : FadeInDown.duration(260)}
              layout={reduce ? undefined : LinearTransition.duration(200)}
              style={[card.box, styles.item]}>
              <View style={styles.row}>
                <Thumb name={item.name} color={color} />
                <View style={styles.flex}>
                  <Text style={styles.name}>{item.name}</Text>
                  {comboText(items, i) && <Text style={card.text}>{comboText(items, i)}</Text>}
                </View>
              </View>
              <View style={styles.tools}>
                {item.cardio ? (
                  <>
                    <IconButton
                      icon="minus" label={`Menos um minuto de ${item.name}`} onPress={() => apply((s) => nudgeCardio(s, i, -1, Date.now()))} disabled={item.cardio.goalS <= CARDIO_MINUTES.min * 60}
                    />
                    <Pressable style={styles.minutes} onPress={() => setTiming(i)} accessibilityRole="button" accessibilityLabel={`${minutesText(item.cardio.goalS)} de ${item.name}. Mudar o tempo`}>
                      <Text style={styles.target}>{minutesText(item.cardio.goalS)}</Text>
                    </Pressable>
                    <IconButton
                      icon="plus" label={`Mais um minuto de ${item.name}`} onPress={() => apply((s) => nudgeCardio(s, i, 1, Date.now()))} disabled={item.cardio.goalS >= CARDIO_MINUTES.max * 60}
                    />
                  </>
                ) : (
                  <>
                    <IconButton icon="minus" label={`Menos uma série de ${item.name}`} onPress={() => apply((s) => removeRow(s, i))} disabled={!canRemoveRow(item)} />
                    <Text style={styles.target}>{count(countSeries(item.sets), 'série', 'séries')}</Text>
                    <IconButton
                      icon="plus" label={`Mais uma série de ${item.name}`} onPress={() => apply((s) => addRow(s, i))} disabled={countSeries(item.sets) >= MAX_SETS}
                    />
                  </>
                )}
                <View style={styles.flex} />
                <IconButton icon="trash-can-outline" label={`Tirar ${item.name}`} onPress={() => apply((s) => removeItem(s, i))} />
              </View>
            </Animated.View>
          ))}

          <TextButton
            label={formDraft ? 'Continuar o registro que você começou' : 'Já treinei, quero só registrar'}
            onPress={() => router.replace({ pathname: '/registrar-treino', params: { tipo: 'gym' } })}
          />
          {items.length > 0 && <TextButton label="Descartar lista" onPress={onCancel} />}
        </ScrollView>
      </BehindGlass>
      <AddPill label="Adicionar exercícios" color={color} target={behind} onPress={() => setAdding(true)} />
      {timing !== null && timed?.cardio && (
        <MinutesSheet
          name={timed.name} minutes={timed.cardio.goalS / 60} color={color} onClose={() => setTiming(null)}
          onDone={(minutes) => {
            setTiming(null);
            apply((s) => setCardioGoal(s, timing, minutes, Date.now()));
          }}
        />
      )}
      {adding && (
        <ExercisePicker
          title="Adicionar exercícios" modality="gym" kind="gym" cardio taken={items.map((i) => i.name)} takenLabel="No treino" history={history}
          onAdd={(names) => {
            apply((s) => addItems(s, names, history));
            setAdding(false);
          }}
          onClose={() => setAdding(false)}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { ...column, paddingHorizontal: 16, paddingTop: 4, paddingBottom: PILL_ROOM + 24, gap: 12 },
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  item: { padding: 10, gap: 0 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  tools: { flexDirection: 'row', alignItems: 'center', minHeight: MIN_TOUCH },
  minutes: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  target: { minWidth: 62, fontFamily: fonts.titleMedium, fontSize: 14, color: colors.text, textAlign: 'center' },
}));
