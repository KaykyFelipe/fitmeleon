import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CompareCard } from '@/components/evolution/compare-card';
import { MusclesCard } from '@/components/evolution/muscles-card';
import { RecordsCard } from '@/components/evolution/records-card';
import { TailHero } from '@/components/evolution/tail-hero';
import { TimeCard } from '@/components/evolution/time-card';
import { WeightCard } from '@/components/evolution/weight-card';
import { trackScroll } from '@/components/hide-on-scroll';
import { Tail } from '@/components/neon';
import { Cta } from '@/components/onboarding/controls';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { card } from '@/components/profile/card';
import { createScrollSignal, ScrollSignal } from '@/components/profile/seen';
import { SlidingTabs } from '@/components/sliding-tabs';
import { BodyCard } from '@/components/workouts/body-card';
import { ProgressSection } from '@/components/workouts/progress/progress-section';
import { useAuth } from '@/lib/auth';
import { isFirebaseConfigured } from '@/lib/firebase';
import { useMyActivities, type Remote } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { periodOf, PERIODS, within, type PeriodId } from '@/profile/panel';
import type { Activity } from '@/profile/types';
import type { WeightLog } from '@/profile/weight';
import { useMyWeights } from '@/profile/weight-store';
import { colors, fonts } from '@/theme';

const LABELS = PERIODS.map((p) => p.label);
const UNLIT = Array<null>(28).fill(null);

type PanelProps = { activities: Activity[]; weights: Remote<WeightLog | null>; now: Date };

function Panel({ activities, weights, now }: PanelProps) {
  const [id, setId] = useState<PeriodId>('4s');
  const period = periodOf(id, now);
  const { label } = PERIODS.find((p) => p.value === id) ?? PERIODS[0];
  return (
    <>
      <View style={styles.tabs}>
        <SlidingTabs tabs={LABELS} active={label} onChange={(l) => setId(PERIODS.find((p) => p.label === l)?.value ?? '4s')} />
      </View>
      {/* A chave muda com o período: tudo acende e cresce de novo. */}
      <View key={id} style={styles.cards}>
        <TailHero activities={activities} period={period} />
        {within(activities, period).length > 0 ? (
          <>
            <TimeCard activities={activities} period={period} />
            <CompareCard activities={activities} period={period} now={now} />
            <RecordsCard activities={activities} period={period} now={now} />
            <MusclesCard activities={activities} period={period} />
          </>
        ) : (
          <Cta label="Ir treinar" onPress={() => router.navigate('/treinos')} />
        )}
        <WeightCard weights={weights} period={period} now={now} />
      </View>
      {/* Daqui para baixo, nada muda com o período. */}
      <View style={styles.cards}>
        <View>
          <Text style={card.title} accessibilityRole="header">
            Seu corpo nos últimos 7 dias
          </Text>
          <BodyCard activities={activities} now={now} />
        </View>
        <ProgressSection activities={activities} />
      </View>
    </>
  );
}

/** Aba Evolução: um período escolhido no alto muda a tela toda. */
export default function EvolucaoScreen() {
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace();
  const { user } = useAuth();
  const demo = useDemo();
  const activities = useMyActivities(user?.uid);
  const weights = useMyWeights(user?.uid);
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

  return (
    <ScrollSignal.Provider value={signal}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: bottom + 8 }]}
        onScroll={(e) => {
          signal.emit();
          trackScroll(e);
        }}
        scrollEventThrottle={64}>
        <Text style={styles.title} accessibilityRole="header">
          Evolução
        </Text>
        {waiting ? (
          <ActivityIndicator style={styles.loading} color={colors.action} accessibilityLabel="Carregando sua evolução" />
        ) : activities.status === 'error' ? (
          <View style={[card.box, styles.message]}>
            <Text style={styles.messageTitle}>Não deu para carregar seus treinos</Text>
            <Text style={[card.text, styles.center]}>Confira a internet. Sua evolução aparece aqui assim que a conexão voltar.</Text>
          </View>
        ) : list.length === 0 ? (
          <>
            <View style={styles.empty}>
              <Tail pieces={UNLIT} width={220} />
              <View style={styles.words}>
                <Text style={styles.messageTitle}>Sua cauda ainda está apagada</Text>
                <Text style={[card.text, styles.center]}>Cada dia de treino acende um pedaço dela, na cor do que você treinou.</Text>
              </View>
              <Cta label="Fazer o primeiro treino" onPress={() => router.navigate('/treinos')} />
            </View>
            {/* Dá para acompanhar o peso antes do primeiro treino. */}
            <WeightCard weights={weights} period={periodOf('4s', now)} now={now} />
          </>
        ) : (
          <Panel key={demo ? 'exemplo' : 'real'} activities={list} weights={weights} now={now} />
        )}
      </ScrollView>
    </ScrollSignal.Provider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  title: { fontFamily: fonts.title, fontSize: 28, color: colors.text },
  loading: { marginTop: 160 },
  tabs: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  cards: { gap: 14 },
  message: { alignItems: 'center', paddingVertical: 32, gap: 6 },
  messageTitle: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text, textAlign: 'center' },
  center: { textAlign: 'center' },
  empty: { alignItems: 'center', gap: 24, paddingTop: 40 },
  words: { alignItems: 'center', gap: 4 },
});
