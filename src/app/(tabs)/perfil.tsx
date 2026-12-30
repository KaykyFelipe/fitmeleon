import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClearEdge } from '@/components/apple-bar';
import { trackScroll } from '@/components/hide-on-scroll';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { useCard } from '@/components/profile/card';
import { ProfileHeader } from '@/components/profile/profile-header';
import { createScrollSignal, ScrollSignal } from '@/components/profile/seen';
import { StreakCard } from '@/components/profile/streak-card';
import { WeekCard } from '@/components/profile/week-card';
import { SlidingTabs } from '@/components/sliding-tabs';
import { ActivityList } from '@/components/workouts/activity-list';
import { useFollowerCount, useFollows } from '@/feed/follows';
import { useAuth } from '@/lib/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { useMyActivities, useMyProfile, useOnboardingName } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { fonts, themed, useTheme } from '@/theme';

const TABS = ['Resumo', 'Atividades', 'Medalhas'] as const;
type Tab = (typeof TABS)[number];

export default function PerfilScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace();
  const { user } = useAuth();
  const demo = useDemo();
  const [tab, setTab] = useState<Tab>('Resumo');
  // Outra tela pode pedir uma aba, como depois de salvar um treino. `vez` muda a cada pedido.
  const { aba, vez } = useLocalSearchParams<{ aba?: string; vez?: string }>();
  const [answered, setAnswered] = useState<string | undefined>();
  if (vez !== answered) {
    setAnswered(vez);
    setTab(TABS.find((t) => t === aba) ?? 'Resumo');
  }
  const [signal] = useState(createScrollSignal);
  const [now, setNow] = useState(() => new Date());
  const profile = useMyProfile(user?.uid);
  const activities = useMyActivities(user?.uid);
  const onboardingName = useOnboardingName(user?.uid);

  // A aba fica aberta de um dia para o outro: ao voltar, "hoje" precisa ser hoje.
  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
      // Escondido atrás de outra tela, o gráfico não sabia que já dava para ser visto.
      const timer = setTimeout(signal.emit, 300);
      return () => clearTimeout(timer);
    }, [signal]),
  );

  const follows = useFollows(user?.uid);
  const following = follows ? [...follows.values()].filter((s) => s === 'accepted').length : null;
  const followers = useFollowerCount(user?.uid);

  const saved = profile.status === 'ready' ? profile.value : undefined;
  const waiting = isFirebaseConfigured && (profile.status === 'loading' || activities.status === 'loading');

  return (
    <ScrollSignal.Provider value={signal}>
      <ScrollView
        style={styles.screen}
        scrollEventThrottle={32}
        onScroll={(e) => {
          signal.emit();
          trackScroll(e);
        }}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: bottom + 8 }]}>
        {!isFirebaseConfigured && !demo && (
          <View style={card.box}>
            <Text style={card.title}>Firebase não configurado</Text>
            <Text style={card.text}>
              Copie o arquivo .env.example para .env, preencha com os dados do projeto e reinicie o app.
            </Text>
          </View>
        )}

        {waiting ? (
          <ActivityIndicator style={styles.loading} color={colors.action} accessibilityLabel="Carregando o perfil" />
        ) : (
          <>
            <ProfileHeader
              name={saved?.name || onboardingName}
              profile={saved && !demo ? { ...saved, followers: followers ?? saved.followers, following: following ?? saved.following } : saved}
              onActivities={() => setTab('Atividades')}
              activityCount={activities.status === 'ready' ? activities.value.length : null}
            />
            <View style={styles.tabs}>
              <SlidingTabs tabs={TABS} active={tab} onChange={setTab} />
            </View>
            {tab === 'Medalhas' ? (
              <View style={[card.box, styles.soon]}>
                <Text style={styles.soonTitle}>Medalhas em breve</Text>
                <Text style={[card.text, styles.center]}>As 12 medalhas vão aparecer aqui, com o que falta para ganhar cada uma.</Text>
              </View>
            ) : activities.status === 'ready' && tab === 'Atividades' ? (
              <ActivityList key={demo ? 'exemplo' : 'real'} activities={activities.value} now={now} />
            ) : activities.status === 'ready' ? (
              <View key={demo ? 'exemplo' : 'real'} style={styles.cards}>
                <WeekCard activities={activities.value} now={now} />
                <StreakCard activities={activities.value} now={now} />
              </View>
            ) : (
              <View style={[card.box, styles.soon]}>
                <Text style={styles.soonTitle}>Não deu para carregar seus treinos</Text>
                <Text style={[card.text, styles.center]}>Confira a internet. Eles aparecem aqui assim que a conexão voltar.</Text>
              </View>
            )}
          </>
        )}
        <ClearEdge />
      </ScrollView>
    </ScrollSignal.Provider>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  loading: { marginTop: 160 },
  tabs: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  cards: { gap: 14 },
  soon: { alignItems: 'center', paddingVertical: 32, gap: 6 },
  soonTitle: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text, textAlign: 'center' },
  center: { textAlign: 'center' },
}));
