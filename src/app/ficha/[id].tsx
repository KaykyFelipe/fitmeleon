import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Folder, folderHeight } from '@/components/neon';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { Thumb } from '@/components/workouts/exercise-picker';
import { Papers } from '@/components/workouts/folder-papers';
import { useMoveClock } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import type { Activity } from '@/profile/types';
import { colors, fonts, MODALITIES, SPRING } from '@/theme';
import { findExercise } from '@/workouts/catalog';
import { count, kg } from '@/workouts/describe';
import { heaviest, lastSets, start, type LiveSession } from '@/workouts/live';
import { openLiveSession, putLiveSession } from '@/workouts/live-store';
import { useMyPlans } from '@/workouts/plan-store';
import { planMeta, planSession, type Plan } from '@/workouts/plans';
import { newId } from '@/workouts/save';

const { color } = MODALITIES.gym;

/** Monta o treino pela ficha e já liga o relógio. */
const beginPlan = (uid: string, plan: Plan, history: Activity[]) => putLiveSession(uid, start(planSession(plan, newId(), history), Date.now()));

/** A pasta abre sozinha ao entrar; tocar nela fecha e abre. */
function OpenFolder({ plan, meta, clock }: { plan: Plan; meta: string; clock: ReturnType<typeof useMoveClock> }) {
  const width = Math.min(useWindowDimensions().width, 560) - 32;
  const reduce = useReduceMotion();
  const [opened, setOpened] = useState(true);
  const open = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    open.set(reduce ? 1 : withDelay(180, withSpring(1, SPRING)));
  }, [open, reduce]);
  const toggle = () => {
    const to = opened ? 0 : 1;
    open.set(reduce ? to : withSpring(to, SPRING));
    setOpened(!opened);
  };
  return (
    <View style={{ paddingTop: folderHeight(width) * 0.36 }}>
      <Tap onPress={toggle} accessibilityLabel={`${opened ? 'Fechar' : 'Abrir'} a pasta da ficha ${plan.letter}`}>
        <Folder tab={plan.letter} name={plan.name} meta={meta} modality="gym" width={width} lit open={open}>
          <Papers names={plan.exercises.map((e) => e.name)} open={open} width={width} color={color} clock={clock} />
        </Folder>
      </Tap>
    </View>
  );
}

export default function FichaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const clock = useMoveClock();
  const { user } = useAuth();
  const uid = user?.uid;
  const plans = useMyPlans(uid);
  const activities = useMyActivities(uid);
  const [live, setLive] = useState<LiveSession | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      setConfirming(false);
      if (uid) openLiveSession(uid).then((s) => alive && setLive(s));
      return () => {
        alive = false;
      };
    }, [uid]),
  );

  const plan = plans.status === 'ready' ? plans.value.find((p) => p.id === id) : undefined;
  if (!plan) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Ficha" fallback="/treinos" />
        {plans.status === 'loading' ? (
          <ActivityIndicator style={styles.loading} color={color} />
        ) : (
          <Text style={[card.text, styles.notice]}>
            {plans.status === 'error' ? 'Não deu para carregar esta ficha. Confira a internet e tente de novo.' : 'Esta ficha não existe mais.'}
          </Text>
        )}
      </View>
    );
  }

  const history = activities.status === 'ready' ? activities.value : [];
  // Lista montada e nunca começada pode dar lugar à ficha; treino com o relógio andando, só se a pessoa confirmar.
  const running = live !== null && live.startedAt !== null;
  const mine = running && live.planId === plan.id;

  const begin = async () => {
    if (!uid) return;
    setFailed(false);
    try {
      await beginPlan(uid, plan, history);
      router.push('/treino-ao-vivo');
    } catch {
      setFailed(true);
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title={`Ficha ${plan.letter}`} fallback="/treinos" />
      <ScrollView contentContainerStyle={styles.content}>
        <OpenFolder plan={plan} meta={planMeta(plan, history, new Date())} clock={clock} />

        <View style={styles.head}>
          <Text style={card.title} accessibilityRole="header">
            Exercícios
          </Text>
          <TextButton label="Editar ficha" onPress={() => router.push({ pathname: '/editar-ficha', params: { id: plan.id } })} />
        </View>
        {plan.exercises.map((e, i) => {
          const known = findExercise(e.name);
          const best = heaviest(lastSets(history, e.name));
          return (
            <Pressable
              key={`${i}-${e.name}`}
              style={({ pressed }) => [card.box, styles.row, pressed && styles.pressed]}
              disabled={!known}
              onPress={() => known && router.push({ pathname: '/exercicio/[id]', params: { id: known.id } })}
              accessibilityRole={known ? 'button' : undefined}>
              <Thumb name={e.name} color={color} clock={clock} />
              <View style={styles.flex}>
                <Text style={styles.name}>{e.name}</Text>
                <Text style={card.text}>
                  {count(e.sets, 'série', 'séries')} de {e.reps}
                  {best && best.kg > 0 ? ` · Última vez: ${kg(best.kg)}` : ''}
                </Text>
              </View>
              {known && <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />}
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {failed && (
          <Text style={card.text} accessibilityRole="alert">
            Não deu para começar o treino. Tente de novo.
          </Text>
        )}
        {running && !mine && <Text style={card.text}>Você tem outro treino aberto. Termine ou apague ele para usar esta ficha.</Text>}
        {running ? (
          <Cta label={mine ? 'Continuar treino' : 'Continuar o treino aberto'} onPress={() => router.push('/treino-ao-vivo')} color={color} />
        ) : (
          <Cta label={`Treinar ficha ${plan.letter}`} onPress={begin} busy={activities.status === 'loading'} disabled={!uid} color={color} />
        )}
        {running && !mine && (
          <TextButton
            label={confirming ? 'Toque de novo para apagar o outro treino' : 'Apagar o outro e treinar esta ficha'}
            onPress={() => (confirming ? begin() : setConfirming(true))}
          />
        )}
      </View>
    </View>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, overflow: 'hidden' },
  loading: { marginTop: 120 },
  notice: { padding: 24, textAlign: 'center' },
  content: { ...column, paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 10 },
  pressed: { opacity: 0.7 },
  flex: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  footer: { ...column, paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: colors.divider },
});
