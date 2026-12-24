import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Empty } from '@/components/neon';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { BodyMap, type BodyColors } from '@/components/workouts/body-map';
import { MoveFigure, useMoveClock } from '@/components/workouts/move-figure';
import { ExerciseProgress } from '@/components/workouts/progress/exercise-progress';
import { useAuth } from '@/lib/auth';
import { useMyActivities } from '@/profile/data';
import { fonts, themed, useTheme } from '@/theme';
import { EXERCISES } from '@/workouts/catalog';
import { joinNames } from '@/workouts/describe';
import { MUSCLES, sideOf } from '@/workouts/muscles';
import { sportOf } from '@/workouts/open-exercise';
import { trained } from '@/workouts/progress';

/** Largura reservada para o corpo, ao lado do boneco. */
const BODY = 100;
/** O gráfico apagado: uma linha que sobe. */
const CLIMB = 'M4 54C20 50 26 40 40 42S62 30 74 30S98 12 116 6';

export default function ExercicioScreen() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const clock = useMoveClock();
  const { id, nome, esporte } = useLocalSearchParams<{ id: string; nome?: string; esporte?: string }>();
  const { user } = useAuth();
  const activities = useMyActivities(user?.uid);
  const [now] = useState(() => new Date());

  const exercise = EXERCISES.find((e) => e.id === id);
  const history = activities.status === 'ready' ? trained(activities.value).find((t) => t.id === id) : undefined;
  // Exercício que a pessoa escreveu: não tem desenho, mas tem evolução.
  const name = exercise?.name ?? history?.name ?? nome;
  const { color } = modalities[sportOf(esporte)];

  if (!name) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Exercício" fallback="/exercicios" />
        {activities.status === 'loading' ? (
          <ActivityIndicator style={styles.missing} color={colors.action} />
        ) : (
          <Text style={[card.text, styles.missing]}>
            {activities.status === 'error' ? 'Não deu para carregar. Confira a internet.' : 'Este exercício não está no catálogo nem nos seus treinos.'}
          </Text>
        )}
      </View>
    );
  }

  const colored: BodyColors = exercise ? { [exercise.primary]: { color, level: 1 } } : {};
  exercise?.secondary.forEach((m) => (colored[m] = { color, level: 0.45 }));
  const stage = Math.min(300, Math.min(width, 560) - 32 - BODY);

  return (
    <View style={styles.screen}>
      <ScreenHeader title={name} fallback="/exercicios" />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        {exercise ? (
          <>
            <View style={styles.stage}>
              <View accessible accessibilityRole="image" accessibilityLabel={`Boneco fazendo ${exercise.name}`}>
                <MoveFigure move={exercise.move} load={exercise.load} muscle={exercise.primary} color={color} width={stage} height={190} clock={clock} />
              </View>
              <BodyMap side={sideOf(exercise.primary)} height={190} colored={colored} cascade />
            </View>
            <View>
              <Text style={styles.main}>{MUSCLES[exercise.primary]}</Text>
              <Text style={card.text}>
                {exercise.secondary.length > 0 && `${exercise.secondary.length > 1 ? 'Ajudam' : 'Ajuda'}: ${joinNames(exercise.secondary.map((m) => MUSCLES[m])).toLowerCase()}. `}
                Equipamento: {exercise.equipment.toLowerCase()}.
              </Text>
            </View>
          </>
        ) : (
          <Text style={card.text}>Exercício que você escreveu. Ele não tem desenho.</Text>
        )}

        {history ? (
          <ExerciseProgress sessions={history.sessions} color={modalities.gym.color} now={now} />
        ) : activities.status === 'error' ? (
          <Text style={card.text}>Não deu para carregar a sua evolução. Confira a internet.</Text>
        ) : (
          activities.status === 'ready' && (
            <View style={card.box}>
              <Empty path={CLIMB} box={[0, 0, 120, 60]} title="Sua evolução começa aqui" text="Faça este exercício em um treino de musculação para acender o gráfico." />
            </View>
          )
        )}

        {exercise && <Text style={card.text}>Desenho ilustrativo. Na dúvida sobre a execução, procure um profissional de educação física.</Text>}
      </ScrollView>
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  missing: { textAlign: 'center', padding: 32 },
  stage: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  main: { fontFamily: fonts.title, fontSize: 24, lineHeight: 30, color: colors.text },
}));
