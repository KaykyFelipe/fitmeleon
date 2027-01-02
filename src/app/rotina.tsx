import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEraseMeal } from '@/components/diet/erase-meal';
import { RoutineList } from '@/components/diet/routine-list';
import { ScreenHeader } from '@/components/profile/screen-header';
import { useAuth } from '@/lib/auth';
import { follow } from '@/nutrition/diet';
import { saveDiet, useDiet } from '@/nutrition/diet-store';
import type { Move } from '@/nutrition/routine';
import { usePlan } from '@/profile/plan';
import { fonts, themed, useTheme } from '@/theme';

/** As refeições do dia, as mesmas da aba Dieta: é uma lista só. */
export default function RotinaScreen() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const uid = user?.uid;
  const { color } = modalities.meal;
  const { diet, eater } = useDiet(uid);
  const plan = usePlan(uid);
  const before = diet.status === 'ready' ? diet.value : null;
  const { erase, sheet } = useEraseMeal({ uid, diet: before, goals: plan && eater.status === 'ready' ? eater.value.goals : null, color });
  const move = (m: Move) => {
    if (!before) return;
    if (m.to) return saveDiet(uid, follow(before, m));
    const gone = before.meals.find((x) => x === m.from);
    if (gone) erase(gone);
  };
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Minha rotina" fallback="/meus-dados" />
      {before ? (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
          <RoutineList value={before.meals} color={color} onMove={move} />
        </ScrollView>
      ) : diet.status === 'error' ? (
        <Text style={styles.error}>Não deu para carregar. Confira a internet e tente de novo.</Text>
      ) : (
        <ActivityIndicator style={styles.wait} color={color} />
      )}
      {sheet}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, paddingTop: 8, width: '100%', maxWidth: 560, alignSelf: 'center' },
  wait: { marginTop: 120 },
  error: { padding: 24, textAlign: 'center', fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
}));
