import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { colors, fonts, MIN_TOUCH } from '@/theme';
import { count } from '@/workouts/describe';
import { addItems, doneSets, finish, goTo, lastWorkout, MAX_SETS, nextIndex, removeItem, setTarget, start, type LiveSession } from '@/workouts/live';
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
  /** Seta de voltar no meio do treino. */
  onBack: () => void;
  onCancel: () => void;
};

/** Montagem do treino e, no meio dele, a lista para trocar de exercício, mudar as séries ou terminar. */
export function ExerciseList({ session, history, formDraft, color, clock, apply, onBack, onCancel }: Props) {
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();

  const { items } = session;
  const running = session.startedAt !== null;
  const made = doneSets(session);
  const open = nextIndex(session) !== null;
  const last = items.length === 0 ? lastWorkout(history) : null;

  const add = (names: string[]) => apply((s) => addItems(s, names, history));

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title={running ? 'Exercícios do treino' : 'Treino ao vivo'} fallback="/treinos" onBack={running ? onBack : undefined} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {items.length === 0 && <Text style={card.text}>Escolha os exercícios de hoje. Depois é só marcar cada série, com a carga e as repetições.</Text>}

        {last && (
          <LastWorkoutCard title="Repetir o último treino" last={last} color={color} clock={clock} onPress={() => add(last.names)} />
        )}

        {items.map((item, i) => (
          <Animated.View
            key={`${i}-${item.name}`}
            entering={reduce ? undefined : FadeInDown.duration(260)}
            layout={reduce ? undefined : LinearTransition.duration(200)}
            style={[card.box, styles.item, running && i === session.at && { borderColor: color }]}>
            <Pressable
              style={styles.row}
              onPress={() => apply((s) => goTo(s, i))}
              disabled={!running}
              accessibilityRole={running ? 'button' : undefined}
              accessibilityLabel={running ? `Ir para ${item.name}` : undefined}>
              <Thumb name={item.name} color={color} clock={clock} />
              <View style={styles.flex}>
                <Text style={styles.name}>{item.name}</Text>
                {running && (
                  <Text style={[card.text, item.done.length >= item.target && { color }]}>
                    {item.done.length >= item.target
                      ? 'Feito'
                      : `${item.skipped ? 'Pulado · ' : ''}${item.done.length} de ${count(item.target, 'série', 'séries')}`}
                  </Text>
                )}
              </View>
              {running && <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />}
            </Pressable>
            <View style={styles.tools}>
              <IconButton icon="minus" label={`Menos uma série de ${item.name}`} onPress={() => apply((s) => setTarget(s, i, item.target - 1))} />
              <Text style={styles.target}>{count(item.target, 'série', 'séries')}</Text>
              <IconButton
                icon="plus" label={`Mais uma série de ${item.name}`} onPress={() => apply((s) => setTarget(s, i, Math.min(MAX_SETS, item.target + 1)))}
              />
              <View style={styles.flex} />
              {item.done.length === 0 && <IconButton icon="trash-can-outline" label={`Tirar ${item.name}`} onPress={() => apply((s) => removeItem(s, i))} />}
            </View>
          </Animated.View>
        ))}

        <Text style={styles.section} accessibilityRole="header">
          {items.length === 0 ? 'Escolher exercícios' : 'Colocar mais um'}
        </Text>
        <ExercisePicker chosen={items.map((i) => i.name)} history={history} color={color} clock={clock} onPick={(n) => add([n])} />

        {!running && (
          <TextButton
            label={formDraft ? 'Continuar o registro que você começou' : 'Já treinei, quero só registrar'}
            onPress={() => router.replace({ pathname: '/registrar-treino', params: { tipo: 'gym' } })}
          />
        )}
        {(running || items.length > 0) && <TextButton label={running ? 'Cancelar treino' : 'Descartar lista'} onPress={onCancel} />}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {running && !open && made === 0 && <Text style={card.text}>Você pulou todos os exercícios. Toque em um deles para fazer ou coloque mais um.</Text>}
        {running && open && made > 0 && <TextButton label="Terminar treino agora" onPress={() => apply(finish)} />}
        {running && !open && made > 0 ? (
          <Cta label="Terminar treino" onPress={() => apply(finish)} color={color} />
        ) : (
          <Cta label={running ? 'Voltar ao treino' : 'Começar treino'} onPress={() => apply((s) => start(s, Date.now()))} disabled={!open} color={color} />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const styles = StyleSheet.create({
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
});
