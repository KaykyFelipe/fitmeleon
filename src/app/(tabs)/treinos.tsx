import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarSpace } from '@/components/pill-tab-bar';
import { card } from '@/components/profile/card';
import { modalityLabel } from '@/components/profile/modality-picker';
import { createScrollSignal, ScrollSignal } from '@/components/profile/seen';
import { ActivityRow, MODALITY_ICON } from '@/components/workouts/activity-row';
import { BodyCard } from '@/components/workouts/body-card';
import { DaysCard } from '@/components/workouts/days-card';
import { MoveFigure, useMoveClock } from '@/components/workouts/move-figure';
import { PlansSection } from '@/components/workouts/plans-section';
import { ProgressSection } from '@/components/workouts/progress/progress-section';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { colors, fonts, MIN_TOUCH, MODALITIES } from '@/theme';
import { EXERCISES } from '@/workouts/catalog';
import { MANUAL, type ManualModality } from '@/workouts/form';
import { openLiveSession } from '@/workouts/live-store';
import { useMyPlans } from '@/workouts/plan-store';
import { openDrafts } from '@/workouts/save';

const HINT: Record<ManualModality, string> = {
  gym: 'Ao vivo: marque cada série',
  crossfit: 'WOD e resultado',
  home: 'Exercícios e tempo',
};

export default function TreinosScreen() {
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace();
  const reduce = useReduceMotion();
  const clock = useMoveClock();
  const { user } = useAuth();
  const uid = user?.uid;
  const activities = useMyActivities(uid);
  const plans = useMyPlans(uid);
  const [signal] = useState(createScrollSignal);
  const [drafts, setDrafts] = useState<ManualModality[]>([]);
  const [now, setNow] = useState(() => new Date());

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setNow(new Date());
      const timer = setTimeout(signal.emit, 300);
      // Na academia, o que se continua é o treino ao vivo; o registro à mão fica dentro dele.
      (uid ? Promise.all([openDrafts(uid), openLiveSession(uid)]) : Promise.resolve([[], null] as const)).then(([open, live]) => {
        if (alive) setDrafts([...open.filter((m) => m !== 'gym'), ...(live ? (['gym'] as const) : [])]);
      });
      return () => {
        alive = false;
        clearTimeout(timer);
      };
    }, [signal, uid]),
  );

  const list = activities.status === 'ready' ? activities.value : [];

  return (
    <ScrollSignal.Provider value={signal}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: bottom + 8 }]}
        onScroll={signal.emit}
        scrollEventThrottle={64}>
        <View style={styles.head}>
          <View style={styles.flex}>
            <Text style={styles.title} accessibilityRole="header">
              Treinos
            </Text>
            <Text style={card.text}>Cada treino pinta o seu corpo.</Text>
          </View>
          <Pressable style={styles.search} onPress={() => router.push('/exercicios')} accessibilityRole="button" accessibilityLabel="Procurar exercícios">
            <MaterialCommunityIcons name="magnify" size={22} color={colors.text} />
          </Pressable>
        </View>

        {activities.status === 'error' && <Text style={card.text}>Não deu para carregar seus treinos. Confira a internet.</Text>}
        <BodyCard activities={list} now={now} />
        <PlansSection plans={plans} history={list} now={now} />

        <Text style={styles.section} accessibilityRole="header">
          Treinar
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.cards}>
          {MANUAL.map((m, i) => {
            const draft = drafts.includes(m);
            const { color } = MODALITIES[m];
            const main = m === 'gym';
            return (
              <Animated.View key={m} entering={reduce ? undefined : FadeInRight.duration(320).delay(120 + i * 80)}>
                <Pressable
                  style={({ pressed }) => [
                    styles.option,
                    main ? { width: 216, backgroundColor: color, borderColor: color } : { borderColor: draft ? color : colors.cardBorder },
                    pressed && styles.pressed,
                  ]}
                  onPress={() => (main ? router.push('/treino-ao-vivo') : router.push({ pathname: '/registrar-treino', params: { tipo: m } }))}
                  accessibilityRole="button"
                  accessibilityLabel={`${draft ? 'Continuar' : main ? 'Treinar' : 'Registrar'} ${modalityLabel(m)}`}>
                  <View style={styles.watermark}>
                    <MaterialCommunityIcons name={MODALITY_ICON[m]} size={112} color={main ? '#8a57f0' : `${color}30`} />
                  </View>
                  <Text style={[styles.optionTitle, main && styles.onColor]}>{modalityLabel(m)}</Text>
                  <Text style={[styles.hint, main ? styles.hintOnColor : draft && { color }]}>{draft ? 'Continuar de onde parou' : HINT[m]}</Text>
                </Pressable>
              </Animated.View>
            );
          })}
        </ScrollView>
        <Text style={card.text}>Corrida não se registra à mão: ela vai chegar pela saúde do celular, com o percurso.</Text>

        {list.length > 0 && <DaysCard activities={list} now={now} />}
        <ProgressSection activities={list} />

        <Pressable style={({ pressed }) => [card.box, styles.library, pressed && styles.pressed]} onPress={() => router.push('/exercicios')} accessibilityRole="button">
          <View style={styles.flex}>
            <Text style={styles.optionTitle}>Exercícios</Text>
            <Text style={card.text}>{EXERCISES.length} movimentos. Toque no músculo e veja como se faz.</Text>
          </View>
          <MoveFigure move="squat" load="bar" muscle="quads" color={MODALITIES.gym.color} width={90} height={104} clock={clock} />
        </Pressable>

        {list.length > 0 && (
          <>
            <View style={styles.head}>
              <Text style={styles.section} accessibilityRole="header">
                Últimos treinos
              </Text>
              <Pressable
                style={styles.all}
                onPress={() => router.navigate({ pathname: '/perfil', params: { aba: 'Atividades', vez: String(Date.now()) } })}
                accessibilityRole="button">
                <Text style={styles.allText}>Ver todos</Text>
              </Pressable>
            </View>
            {list.slice(0, 3).map((a, i) => (
              <ActivityRow key={a.id} activity={a} now={now} index={i} />
            ))}
          </>
        )}
      </ScrollView>
    </ScrollSignal.Provider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  flex: { flex: 1, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.title, fontSize: 28, color: colors.text },
  search: {
    width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: 22, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center',
  },
  section: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text, marginTop: 6 },
  bleed: { marginHorizontal: -16, flexGrow: 0 },
  cards: { gap: 10, paddingHorizontal: 16 },
  option: {
    width: 158, height: 168, padding: 14, borderRadius: 24, borderWidth: 1, backgroundColor: colors.card, justifyContent: 'flex-end', gap: 2, overflow: 'hidden',
  },
  watermark: { position: 'absolute', top: -14, right: -14 },
  pressed: { opacity: 0.7 },
  optionTitle: { fontFamily: fonts.titleMedium, fontSize: 19, color: colors.text },
  onColor: { color: colors.onColor },
  hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  hintOnColor: { color: '#1d0c42' },
  library: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  all: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingLeft: 12 },
  allText: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.action },
});
