import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { card } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { BodyMap, type BodyColors } from '@/components/workouts/body-map';
import { MoveFigure, useMoveClock } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { useMyActivities } from '@/profile/data';
import { colors, fonts, MODALITIES } from '@/theme';
import { EXERCISES, findExercise } from '@/workouts/catalog';
import { kg, relativeDay } from '@/workouts/describe';
import { MUSCLES, sideOf } from '@/workouts/muscles';

/** "Ombros, tríceps e lombar" */
function join(names: string[]): string {
  const text = names.map((n, i) => (i ? n.toLowerCase() : n));
  return text.length < 2 ? text.join('') : `${text.slice(0, -1).join(', ')} e ${text[text.length - 1]}`;
}

export default function ExercicioScreen() {
  const insets = useSafeAreaInsets();
  const clock = useMoveClock();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const activities = useMyActivities(user?.uid);
  const exercise = EXERCISES.find((e) => e.id === id);

  if (!exercise) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Exercício" fallback="/exercicios" />
        <Text style={[card.text, styles.missing]}>Este exercício não existe no catálogo.</Text>
      </View>
    );
  }

  const color = MODALITIES.gym.color;
  const colored: BodyColors = { [exercise.primary]: { color, level: 1 } };
  exercise.secondary.forEach((m) => (colored[m] = { color, level: 0.45 }));

  // A lista vem da mais nova para a mais antiga.
  const history = activities.status === 'ready' ? activities.value : [];
  const last = history.find((a) => a.sets.some((s) => findExercise(s.exercise)?.id === exercise.id));
  const sets = last?.sets.filter((s) => findExercise(s.exercise)?.id === exercise.id) ?? [];

  return (
    <View style={styles.screen}>
      <ScreenHeader title={exercise.name} fallback="/exercicios" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.stage} accessible accessibilityRole="image" accessibilityLabel={`Boneco fazendo ${exercise.name}`}>
          <MoveFigure move={exercise.move} load={exercise.load} muscle={exercise.primary} color={color} width={300} height={240} clock={clock} />
        </View>

        <View style={[card.box, styles.muscles]}>
          <BodyMap side={sideOf(exercise.primary)} height={190} colored={colored} cascade />
          <View style={styles.facts}>
            <View>
              <Text style={styles.label}>Principal</Text>
              <Text style={[styles.main, { color }]}>{MUSCLES[exercise.primary]}</Text>
            </View>
            {exercise.secondary.length > 0 && (
              <View>
                <Text style={styles.label}>Ajudam</Text>
                <Text style={styles.value}>{join(exercise.secondary.map((m) => MUSCLES[m]))}</Text>
              </View>
            )}
            <View>
              <Text style={styles.label}>Equipamento</Text>
              <Text style={styles.value}>{exercise.equipment}</Text>
            </View>
          </View>
        </View>

        {last && (
          <View style={card.box}>
            <Text style={card.title} accessibilityRole="header">
              Sua última vez
            </Text>
            <Text style={card.text}>{relativeDay(last.startAt, new Date())}</Text>
            <View style={styles.sets}>
              {sets.map((s, i) => (
                <View key={i} style={styles.set}>
                  <Text style={styles.setText}>{s.weightKg > 0 ? `${kg(s.weightKg)} × ${s.reps}` : `${s.reps} rep.`}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <Text style={card.text}>Desenho ilustrativo. Na dúvida sobre a execução, procure um profissional de educação física.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  missing: { textAlign: 'center', padding: 32 },
  stage: { alignItems: 'center', paddingVertical: 8 },
  muscles: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  facts: { flex: 1, gap: 14 },
  label: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  main: { fontFamily: fonts.title, fontSize: 24 },
  value: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text },
  sets: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  set: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.divider },
  setText: { fontFamily: fonts.titleMedium, fontSize: 14, color: colors.text },
});
