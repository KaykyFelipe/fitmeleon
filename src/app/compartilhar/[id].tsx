import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, BackHandler, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/profile/screen-header';
import { ShareMaker } from '@/components/share/maker';
import { useAuth } from '@/lib/auth';
import { useMyActivities } from '@/profile/data';
import { fonts, themed, useTheme } from '@/theme';
import { useRoute } from '@/workouts/route';

/** O treino como imagem, para pôr em cima da própria foto e postar em qualquer lugar. Nada sai do celular sozinho. */
export default function CompartilharScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { id, fim } = useLocalSearchParams<{ id: string; fim?: string }>();
  const { user } = useAuth();
  const activities = useMyActivities(user?.uid);
  const activity = activities.status === 'ready' ? activities.value.find((a) => a.id === id) : undefined;
  const route = useRoute(user?.uid, activity);

  // Veio de um treino que acabou de ser salvo: a tela dele já fechou.
  const after = fim === '1';
  useEffect(() => {
    if (!after) return;
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      router.dismissTo('/treinos');
      return true;
    });
    return () => handler.remove();
  }, [after]);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Compartilhar treino" fallback="/treinos" onBack={after ? () => router.dismissTo('/treinos') : undefined} />
      {activity ? (
        <ShareMaker activity={activity} route={route} />
      ) : activities.status === 'loading' ? (
        <ActivityIndicator style={styles.wait} color={colors.action} />
      ) : (
        <Text style={styles.missing}>{activities.status === 'error' ? 'Não deu para carregar. Confira a internet.' : 'Este treino não existe mais.'}</Text>
      )}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  wait: { marginTop: 120, alignItems: 'center', gap: 8 },
  missing: { marginTop: 120, textAlign: 'center', paddingHorizontal: 32, fontFamily: fonts.body, fontSize: 15, color: colors.textSecondary },
}));
