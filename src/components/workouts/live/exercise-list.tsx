import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Cta, TextButton } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { colors, fonts, MIN_TOUCH } from '@/theme';
import { findExercise, sameName } from '@/workouts/catalog';
import { count, relativeDay } from '@/workouts/describe';
import { suggestions } from '@/workouts/exercises';
import { addItems, doneSets, finish, goTo, lastWorkout, MAX_SETS, nextIndex, removeItem, setTarget, start, type LiveSession } from '@/workouts/live';
import { MUSCLES, type Muscle } from '@/workouts/muscles';
import { ExerciseOption, optionGrid } from '../exercise-option';
import { AddButton, IconButton, Input } from '../fields';
import { MoveFigure } from '../move-figure';

const FILTERS: Muscle[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs'];

function Thumb({ name, color, clock }: { name: string; color: string; clock: SharedValue<number> }) {
  const exercise = findExercise(name);
  return (
    <View style={styles.thumb}>
      {exercise ? (
        <MoveFigure move={exercise.move} load={exercise.load} muscle={exercise.primary} color={color} width={60} height={54} clock={clock} />
      ) : (
        <MaterialCommunityIcons name="dumbbell" size={24} color={colors.textSecondary} />
      )}
    </View>
  );
}

type Props = {
  session: LiveSession;
  history: Activity[];
  /** Tem um registro à mão começado e não salvo. */
  formDraft: boolean;
  color: string;
  clock: SharedValue<number>;
  apply: (change: (s: LiveSession) => LiveSession) => void;
  onDiscard: () => void;
};

/** Montagem do treino e, no meio dele, a lista para trocar de exercício, mudar as séries ou terminar. */
export function ExerciseList({ session, history, formDraft, color, clock, apply, onDiscard }: Props) {
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const [query, setQuery] = useState('');
  const [discarding, setDiscarding] = useState(false);

  const { items } = session;
  const running = session.startedAt !== null;
  const made = doneSets(session);
  const open = nextIndex(session) !== null;
  const last = items.length === 0 ? lastWorkout(history) : null;

  const chosen = new Set(items.map((i) => sameName(i.name)));
  const found = suggestions('gym', query, history, { max: 8 + chosen.size, exact: true });
  const options = found.filter((n) => !chosen.has(sameName(n))).slice(0, 8);
  const typed = query.trim();
  const isMuscle = FILTERS.some((m) => MUSCLES[m] === query);
  const custom = typed.length > 1 && !isMuscle && !chosen.has(sameName(typed)) && !found.some((n) => sameName(n) === sameName(typed));

  const add = (names: string[]) => {
    apply((s) => addItems(s, names, history));
    setQuery('');
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title={running ? 'Exercícios do treino' : 'Treino ao vivo'} fallback="/treinos" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {items.length === 0 && <Text style={card.text}>Escolha os exercícios de hoje. Depois é só marcar cada série, com a carga e as repetições.</Text>}

        {last && (
          <Pressable style={({ pressed }) => [card.box, { borderColor: color }, pressed && styles.pressed]} onPress={() => add(last.names)} accessibilityRole="button">
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text style={styles.name}>Repetir o último treino</Text>
                <Text style={card.text}>
                  {last.activity.title}, {relativeDay(last.activity.startAt, new Date()).toLowerCase()}. {count(last.names.length, 'exercício', 'exercícios')}.
                </Text>
              </View>
              <MaterialCommunityIcons name="repeat" size={24} color={color} />
            </View>
            <View style={styles.thumbs}>
              {last.names.slice(0, 4).map((n) => (
                <Thumb key={n} name={n} color={color} clock={clock} />
              ))}
            </View>
          </Pressable>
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
                    {item.done.length >= item.target ? 'Feito' : `${item.done.length} de ${count(item.target, 'série', 'séries')}`}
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
        <Input value={query} onChangeText={setQuery} maxLength={60} placeholder="Nome, músculo ou equipamento" accessibilityLabel="Procurar exercício" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.bleed} contentContainerStyle={styles.chips}>
          {FILTERS.map((m) => (
            <Chip key={m} single label={MUSCLES[m]} selected={query === MUSCLES[m]} onPress={() => setQuery(query === MUSCLES[m] ? '' : MUSCLES[m])} color={color} />
          ))}
        </ScrollView>
        <View style={optionGrid}>
          {options.map((n) => (
            <ExerciseOption key={n} name={n} color={color} clock={clock} onPress={() => add([n])} />
          ))}
        </View>
        {custom && <AddButton label={`Usar “${typed}”`} onPress={() => add([typed])} color={color} />}

        {!running && (
          <TextButton
            label={formDraft ? 'Continuar o registro que você começou' : 'Já treinei, quero só registrar'}
            onPress={() => router.replace({ pathname: '/registrar-treino', params: { tipo: 'gym' } })}
          />
        )}
        {(running || items.length > 0) && (
          <TextButton
            label={discarding ? 'Toque de novo para apagar este treino' : 'Descartar treino'}
            onPress={() => {
              if (discarding) onDiscard();
              setDiscarding(!discarding);
            }}
          />
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {running && open && made > 0 && <TextButton label="Terminar treino agora" onPress={() => apply(finish)} />}
        {running && !open && made > 0 ? (
          <Cta label="Terminar treino" onPress={() => apply(finish)} color={color} />
        ) : (
          <Cta label={running ? 'Voltar ao treino' : 'Começar treino'} onPress={() => apply((s) => start(s, Date.now()))} disabled={items.length === 0} color={color} />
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
  pressed: { opacity: 0.7 },
  thumbs: { flexDirection: 'row', gap: 8 },
  thumb: { width: 64, height: 60, borderRadius: 14, backgroundColor: '#0f1112', alignItems: 'center', justifyContent: 'center' },
  item: { padding: 10, gap: 0 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  tools: { flexDirection: 'row', alignItems: 'center', minHeight: MIN_TOUCH },
  target: { minWidth: 62, fontFamily: fonts.titleMedium, fontSize: 14, color: colors.text, textAlign: 'center' },
  section: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text, marginTop: 6 },
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  chips: { gap: 8, paddingHorizontal: 16 },
  footer: { ...column, paddingHorizontal: 16, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.divider },
});
