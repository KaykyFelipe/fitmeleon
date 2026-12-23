import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { trackScroll } from '@/components/hide-on-scroll';
import { useSvgId } from '@/components/onboarding/use-svg-id';
import { useTabBarSpace } from '@/components/pill-tab-bar';
import { card } from '@/components/profile/card';
import { modalityLabel } from '@/components/profile/modality-picker';
import { createScrollSignal, ScrollSignal } from '@/components/profile/seen';
import { WeekCard } from '@/components/profile/week-card';
import { SportFan } from '@/components/sport-fan';
import { ActivityRow, ModalityIcon } from '@/components/workouts/activity-row';
import { BodyCard } from '@/components/workouts/body-card';
import { DaysCard } from '@/components/workouts/days-card';
import { MoveFigure, useMoveClock } from '@/components/workouts/move-figure';
import { PlansSection } from '@/components/workouts/plans-section';
import { ProgressSection } from '@/components/workouts/progress/progress-section';
import { StartCard } from '@/components/workouts/start-card';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { colors, fonts, MIN_TOUCH, MODALITIES, TIME, type WorkoutModality } from '@/theme';
import { EXERCISES } from '@/workouts/catalog';
import { openLiveSession } from '@/workouts/live-store';
import { useMyPlans } from '@/workouts/plan-store';
import { openDrafts } from '@/workouts/save';
import { useSport } from '@/workouts/sport';

const GLOW = 380;

const LEAD: Record<WorkoutModality, string> = {
  gym: 'Fichas, treino ao vivo e carga.',
  run: 'Distância, tempo e elevação.',
  crossfit: 'Seus WODs e recordes.',
  home: 'Sem academia também conta.',
};

/** A luz do esporte desce do alto da tela. Só enfeite. */
function Light({ color }: { color: string }) {
  const id = useSvgId('luz');
  return (
    <View style={styles.light}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0.34} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** A área de um esporte. Tudo nela, dos números à cor, é só dele. */
function SportArea({ sport }: { sport: WorkoutModality }) {
  const insets = useSafeAreaInsets();
  const bottom = useTabBarSpace();
  const reduce = useReduceMotion();
  const clock = useMoveClock();
  const { user } = useAuth();
  const uid = user?.uid;
  const activities = useMyActivities(uid);
  const plans = useMyPlans(uid);
  const [signal] = useState(createScrollSignal);
  const [drafts, setDrafts] = useState<WorkoutModality[]>([]);
  const [now, setNow] = useState(() => new Date());
  const { color } = MODALITIES[sport];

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

  const list = (activities.status === 'ready' ? activities.value : []).filter((a) => a.modality === sport);
  const library = () => router.push({ pathname: '/exercicios', params: { esporte: sport } });

  return (
    <ScrollSignal.Provider value={signal}>
      <ScrollView
        style={styles.screen}
        onScroll={(e) => {
          signal.emit();
          trackScroll(e);
        }}
        scrollEventThrottle={32}>
        <Light color={color} />
        <Animated.View
          entering={reduce ? undefined : FadeInDown.duration(TIME.swap)}
          style={[styles.content, { paddingTop: insets.top + 16, paddingBottom: bottom + 8 }]}>
          <View style={styles.head}>
            <ModalityIcon modality={sport} size={48} />
            <View style={styles.flex}>
              <Text style={[styles.title, { color }]} accessibilityRole="header">
                {modalityLabel(sport)}
              </Text>
              <Text style={card.text}>{LEAD[sport]}</Text>
            </View>
            {sport !== 'run' && (
              <Pressable style={[styles.search, { borderColor: `${color}80` }]} onPress={library} accessibilityRole="button" accessibilityLabel="Procurar exercícios">
                <MaterialCommunityIcons name="magnify" size={22} color={color} />
              </Pressable>
            )}
          </View>

          <SportFan sport={sport} />

          {activities.status === 'error' && <Text style={card.text}>Não deu para carregar seus treinos. Confira a internet.</Text>}
          <StartCard sport={sport} draft={drafts.includes(sport)} />
          <BodyCard activities={list} now={now} sport={sport} />

          {sport === 'gym' && <PlansSection plans={plans} history={list} now={now} />}
          {sport !== 'gym' ? <WeekCard activities={list} now={now} only={sport} /> : list.length > 0 && <DaysCard activities={list} now={now} color={color} />}
          {sport === 'gym' && <ProgressSection activities={list} />}

          {sport !== 'run' && (
            <Pressable style={({ pressed }) => [card.box, styles.library, pressed && styles.pressed]} onPress={library} accessibilityRole="button">
              <View style={styles.flex}>
                <Text style={styles.libraryTitle}>Exercícios</Text>
                <Text style={card.text}>{EXERCISES.length} movimentos. Toque no músculo e veja como se faz.</Text>
              </View>
              <MoveFigure move="squat" load="bar" muscle="quads" color={color} width={90} height={104} clock={clock} />
            </Pressable>
          )}

          {list.length > 0 && (
            <>
              <View style={styles.between}>
                <Text style={styles.section} accessibilityRole="header">
                  {sport === 'run' ? 'Últimas corridas' : 'Últimos treinos'}
                </Text>
                <Pressable
                  style={styles.all}
                  onPress={() => router.navigate({ pathname: '/perfil', params: { aba: 'Atividades', vez: String(Date.now()) } })}
                  accessibilityRole="button">
                  <Text style={[styles.allText, { color }]}>Ver todos</Text>
                </Pressable>
              </View>
              {list.slice(0, 3).map((a, i) => (
                <ActivityRow key={a.id} activity={a} now={now} index={i} />
              ))}
            </>
          )}
        </Animated.View>
      </ScrollView>
    </ScrollSignal.Provider>
  );
}

/** Área de treino, aberta pelo halter da barra. Mostra o último esporte escolhido; trocar monta tudo de novo, do alto. */
export default function TreinosScreen() {
  const sport = useSport();
  return <SportArea key={sport} sport={sport} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  light: { position: 'absolute', top: 0, left: 0, right: 0, height: GLOW, pointerEvents: 'none' },
  content: { paddingHorizontal: 16, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  flex: { flex: 1, gap: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.title, fontSize: 28, lineHeight: 34 },
  search: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  section: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text, marginTop: 6 },
  pressed: { opacity: 0.7 },
  library: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  libraryTitle: { fontFamily: fonts.titleMedium, fontSize: 19, color: colors.text },
  all: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingLeft: 12 },
  allText: { fontFamily: fonts.bodySemiBold, fontSize: 14 },
});
