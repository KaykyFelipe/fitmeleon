import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClearEdge } from '@/components/apple-bar';
import { MusclesCard } from '@/components/evolution/muscles-card';
import { Overview } from '@/components/evolution/overview';
import { PeriodPicker } from '@/components/evolution/period-picker';
import { RecordsCard } from '@/components/evolution/records-card';
import { TrainCard } from '@/components/evolution/train-card';
import { WeightCard } from '@/components/evolution/weight-card';
import { Cta } from '@/components/onboarding/controls';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { useCard } from '@/components/profile/card';
import { createScrollSignal, ScrollSignal } from '@/components/profile/seen';
import { Light } from '@/components/training/light';
import { ProgressSection } from '@/components/workouts/progress/progress-section';
import { useAuth } from '@/lib/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { useMyActivities, type Remote } from '@/profile/data';
import { useDayColor } from '@/profile/day-color';
import { useDemo } from '@/profile/demo';
import { periodOf, within, type Period, type PeriodId } from '@/profile/panel';
import type { Activity } from '@/profile/types';
import type { WeightLog } from '@/profile/weight';
import { useMyWeights } from '@/profile/weight-store';
import { fonts, themed, useTheme } from '@/theme';

type PanelProps = { activities: Activity[]; weights: Remote<WeightLog | null>; period: Period; now: Date };

/** Use `key` com o período: tudo cresce de novo. */
function Panel({ activities, weights, period, now }: PanelProps) {
  const styles = useStyles();
  const card = useCard();
  const trained = within(activities, period).length > 0;
  return (
    <View style={styles.cards}>
      <Overview activities={activities} period={period} />
      {trained ? (
        <>
          <RecordsCard activities={activities} period={period} now={now} />
          <MusclesCard activities={activities} period={period} />
        </>
      ) : (
        <View style={styles.empty}>
          <Text style={[card.text, styles.center]}>Nenhum treino neste período.</Text>
          <Cta label="Ir treinar" onPress={() => router.navigate('/treinos')} />
        </View>
      )}
      {/* Vale para agora, e não para o período. */}
      <TrainCard activities={activities} now={now} />
      <WeightCard weights={weights} period={period} now={now} />
    </View>
  );
}

/** Aba Evolução: um período escolhido no alto muda a tela toda. */
export default function EvolucaoScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace(false);
  const { user } = useAuth();
  const demo = useDemo();
  const activities = useMyActivities(user?.uid);
  const weights = useMyWeights(user?.uid);
  const color = useDayColor();
  const [id, setId] = useState<PeriodId>('4s');
  const [signal] = useState(createScrollSignal);
  const [now, setNow] = useState(() => new Date());

  // A aba fica aberta de um dia para o outro: ao voltar, "hoje" precisa ser hoje.
  useFocusEffect(
    useCallback(() => {
      setNow(new Date());
      const timer = setTimeout(signal.emit, 300);
      return () => clearTimeout(timer);
    }, [signal]),
  );

  const list = activities.status === 'ready' ? activities.value : [];
  const waiting = isFirebaseConfigured && activities.status === 'loading';
  const period = periodOf(id, now);

  return (
    <ScrollSignal.Provider value={signal}>
      <View style={styles.screen}>
        <Light color={color} />
        <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={[styles.content, { paddingBottom: bottom + 8 }]} onScroll={signal.emit} scrollEventThrottle={64}>
          <View style={styles.head}>
            <Text style={styles.title} accessibilityRole="header">
              Evolução
            </Text>
            {list.length > 0 && <PeriodPicker value={id} onChange={setId} now={now} />}
          </View>
          {waiting ? (
            <ActivityIndicator style={styles.loading} color={colors.action} accessibilityLabel="Carregando sua evolução" />
          ) : activities.status === 'error' ? (
            <View style={[card.box, styles.message]}>
              <Text style={styles.messageTitle}>Não deu para carregar seus treinos</Text>
              <Text style={[card.text, styles.center]}>Confira a internet. Sua evolução aparece aqui assim que a conexão voltar.</Text>
            </View>
          ) : list.length === 0 ? (
            <View style={styles.cards}>
              <Overview activities={list} period={period} />
              <View style={styles.empty}>
                <View style={styles.words}>
                  <Text style={styles.messageTitle}>Seu primeiro treino aparece aqui</Text>
                  <Text style={[card.text, styles.center]}>Cada semana vira uma coluna, na cor dos esportes que você fez.</Text>
                </View>
                <Cta label="Fazer o primeiro treino" onPress={() => router.navigate('/treinos')} />
              </View>
              {/* Dá para acompanhar o peso antes do primeiro treino. */}
              <WeightCard weights={weights} period={period} now={now} />
            </View>
          ) : (
            <>
              <Panel key={`${id}-${demo}`} activities={list} weights={weights} period={period} now={now} />
              {/* Não muda com o período: são sempre os últimos treinos de cada exercício. */}
              <ProgressSection activities={list} />
            </>
          )}
          <ClearEdge />
        </ScrollView>
      </View>
    </ScrollSignal.Provider>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingTop: 12, paddingHorizontal: 16, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 },
  title: { flexShrink: 1, fontFamily: fonts.title, fontSize: 28, lineHeight: 34, color: colors.text },
  loading: { marginTop: 160 },
  cards: { gap: 12 },
  message: { alignItems: 'center', paddingVertical: 32, gap: 6 },
  messageTitle: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text, textAlign: 'center' },
  center: { textAlign: 'center' },
  empty: { alignItems: 'center', gap: 16, paddingVertical: 16 },
  words: { alignItems: 'center', gap: 4 },
}));
