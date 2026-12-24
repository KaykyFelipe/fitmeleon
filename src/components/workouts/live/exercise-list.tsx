import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { fonts, MIN_TOUCH, themed } from '@/theme';
import { countSeries } from '@/workouts/combos';
import { comboText, count } from '@/workouts/describe';
import { addItems, addRow, canRemoveRow, lastWorkout, MAX_SETS, nextIndex, removeItem, removeRow, repeatWorkout, start, type LiveSession } from '@/workouts/live';
import { ExercisePicker, LastWorkoutCard, Thumb } from '../exercise-picker';
import { IconButton } from '../fields';

type Props = {
  session: LiveSession;
  history: Activity[];
  /** Tem um registro à mão começado e não salvo. */
  formDraft: boolean;
  color: string;
  clock: SharedValue<number>;
  apply: (change: (s: LiveSession) => LiveSession) => void;
  onCancel: () => void;
};

/** Montagem do treino sem ficha, antes de o relógio começar. */
export function ExerciseList({ session, history, formDraft, color, clock, apply, onCancel }: Props) {
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();

  const { items } = session;
  const open = nextIndex(session) !== null;
  const last = items.length === 0 ? lastWorkout(history) : null;

  const add = (names: string[]) => apply((s) => addItems(s, names, history));

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Treino ao vivo" fallback="/treinos" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {items.length === 0 && <Text style={card.text}>Escolha os exercícios de hoje. Depois é só marcar cada série, com a carga e as repetições.</Text>}

        {last && (
          <LastWorkoutCard title="Repetir o último treino" last={last} color={color} clock={clock} onPress={() => apply((s) => repeatWorkout(s, last, history))} />
        )}

        {items.map((item, i) => (
          <Animated.View
            key={`${i}-${item.name}`}
            entering={reduce ? undefined : FadeInDown.duration(260)}
            layout={reduce ? undefined : LinearTransition.duration(200)}
            style={[card.box, styles.item]}>
            <View style={styles.row}>
              <Thumb name={item.name} color={color} clock={clock} />
              <View style={styles.flex}>
                <Text style={styles.name}>{item.name}</Text>
                {comboText(items, i) && <Text style={card.text}>{comboText(items, i)}</Text>}
              </View>
            </View>
            <View style={styles.tools}>
              <IconButton icon="minus" label={`Menos uma série de ${item.name}`} onPress={() => apply((s) => removeRow(s, i))} disabled={!canRemoveRow(item)} />
              <Text style={styles.target}>{count(countSeries(item.sets), 'série', 'séries')}</Text>
              <IconButton
                icon="plus" label={`Mais uma série de ${item.name}`} onPress={() => apply((s) => addRow(s, i))} disabled={countSeries(item.sets) >= MAX_SETS}
              />
              <View style={styles.flex} />
              <IconButton icon="trash-can-outline" label={`Tirar ${item.name}`} onPress={() => apply((s) => removeItem(s, i))} />
            </View>
          </Animated.View>
        ))}

        <Text style={styles.section} accessibilityRole="header">
          {items.length === 0 ? 'Escolher exercícios' : 'Colocar mais um'}
        </Text>
        <ExercisePicker chosen={items.map((i) => i.name)} history={history} color={color} clock={clock} onPick={(n) => add([n])} />

        <TextButton
          label={formDraft ? 'Continuar o registro que você começou' : 'Já treinei, quero só registrar'}
          onPress={() => router.replace({ pathname: '/registrar-treino', params: { tipo: 'gym' } })}
        />
        {items.length > 0 && <TextButton label="Descartar lista" onPress={onCancel} />}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Cta label="Começar treino" onPress={() => apply((s) => start(s, Date.now()))} disabled={!open} color={color} />
      </View>
    </KeyboardAvoidingView>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { ...column, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 12 },
  flex: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  item: { padding: 10, gap: 0 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  tools: { flexDirection: 'row', alignItems: 'center', minHeight: MIN_TOUCH },
  target: { minWidth: 62, fontFamily: fonts.titleMedium, fontSize: 14, color: colors.text, textAlign: 'center' },
  section: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text, marginTop: 6 },
  footer: { ...column, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.divider },
}));
