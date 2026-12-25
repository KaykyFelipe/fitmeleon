import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { BehindGlass } from '@/components/glass';
import { ScreenHeader } from '@/components/profile/screen-header';
import { CatalogList } from '@/components/workouts/picker/catalog-list';
import { useAuth } from '@/lib/auth';
import { useMyActivities } from '@/profile/data';
import { themed, useTheme } from '@/theme';
import { MUSCLE_IDS } from '@/workouts/muscles';
import { sportOf } from '@/workouts/open-exercise';
import { exerciseId } from '@/workouts/progress';

/** A biblioteca: a mesma lista da escolha, para consultar. */
export default function ExerciciosScreen() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const { musculo, esporte } = useLocalSearchParams<{ musculo?: string; esporte?: string }>();
  const { user } = useAuth();
  const activities = useMyActivities(user?.uid);
  const sport = sportOf(esporte);
  return (
    <BehindGlass>
      <View style={styles.screen}>
        <ScreenHeader title="Exercícios" fallback="/treinos" />
        <CatalogList
          kind={sport === 'gym' ? 'gym' : 'moves'} history={activities.status === 'ready' ? activities.value : []} color={modalities[sport].color} muscle={MUSCLE_IDS.find((m) => m === musculo)}
          onPress={(name) => router.push({ pathname: '/exercicio/[id]', params: { id: exerciseId(name), nome: name, esporte: sport } })}
        />
      </View>
    </BehindGlass>
  );
}

const useStyles = themed(({ colors }) => ({ screen: { flex: 1, backgroundColor: colors.background } }));
