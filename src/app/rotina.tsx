import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RoutineList } from '@/components/diet/routine-list';
import { ScreenHeader } from '@/components/profile/screen-header';
import { notify } from '@/components/toast';
import { useAuth } from '@/lib/auth';
import { follow } from '@/nutrition/diet';
import { saveDiet, saveRoutine, useDiet } from '@/nutrition/diet-store';
import { moved, type Move } from '@/nutrition/routine';
import { fonts, themed, useTheme } from '@/theme';

/** As refeições do dia, as mesmas do cadastro. A dieta acompanha: muda o horário, entra e sai junto. */
export default function RotinaScreen() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const uid = user?.uid;
  const { color } = modalities.meal;
  const { diet, eater } = useDiet(uid);
  const ready = diet.status === 'ready' && eater.status === 'ready' ? { diet: diet.value, routine: eater.value.routine } : null;
  const move = (m: Move) => {
    if (!ready) return;
    const before = ready;
    saveRoutine(uid, moved(before.routine, m));
    saveDiet(uid, follow(before.diet, m));
    if (!m.to)
      notify(`${m.from!.name}: fora da rotina`, {
        color,
        action: {
          label: 'Desfazer',
          onPress: () => {
            saveRoutine(uid, before.routine);
            saveDiet(uid, before.diet);
          },
        },
      });
  };
  return (
    <View style={styles.screen}>
      <ScreenHeader title="Minha rotina" fallback="/meus-dados" />
      {ready ? (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
          <RoutineList value={ready.routine} color={color} onMove={move} />
        </ScrollView>
      ) : diet.status === 'error' || eater.status === 'error' ? (
        <Text style={styles.error}>Não deu para carregar. Confira a internet e tente de novo.</Text>
      ) : (
        <ActivityIndicator style={styles.wait} color={color} />
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, paddingTop: 8, width: '100%', maxWidth: 560, alignSelf: 'center' },
  wait: { marginTop: 120 },
  error: { padding: 24, textAlign: 'center', fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
}));
