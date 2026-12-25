import { router } from 'expo-router';
import { useEffect, useEffectEvent, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';

import { Cta } from '@/components/onboarding/controls';
import { StreakShow } from '@/components/streak/streak-show';
import { useAuth } from '@/lib/auth';
import { useMyActivities } from '@/profile/data';
import { dropShow, waitingShow } from '@/profile/streak-show';
import { themed, useTheme } from '@/theme';

/** A Sequência em tela cheia: abre sozinha quando um treino acende a semana ou o dia, e também pelo cartão em Treinos. */
export default function StreakScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const { user } = useAuth();
  const activities = useMyActivities(user?.uid);
  const [show] = useState(waitingShow);
  const [now] = useState(() => new Date());
  useEffect(() => dropShow(), []);

  const leave = () => {
    if (show?.next) router.dismissTo(show.next);
    else if (router.canGoBack()) router.back();
    else router.replace('/treinos');
  };
  // O voltar do Android faz o mesmo que Continuar: a tela do treino já fechou.
  const onBack = useEffectEvent(() => {
    leave();
    return true;
  });
  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => onBack());
    return () => handler.remove();
  }, []);

  const list = show?.activities ?? (activities.status === 'ready' ? activities.value : null);
  if (!list)
    return (
      <View style={styles.wait}>
        {activities.status === 'loading' && <ActivityIndicator color={colors.action} />}
        <Cta label="Voltar" onPress={leave} />
      </View>
    );
  return (
    <View style={styles.screen}>
      <StreakShow
        activities={list}
        now={now}
        spark={show}
        onLeave={leave}
        onMonth={show ? undefined : () => router.dismissTo({ pathname: '/perfil', params: { aba: 'Resumo', vez: String(Date.now()) } })}
      />
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  wait: { flex: 1, justifyContent: 'center', gap: 28, padding: 28, backgroundColor: colors.background },
}));
