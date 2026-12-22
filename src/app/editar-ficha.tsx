import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Cta, TextButton } from '@/components/onboarding/controls';
import { card } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { ExercisePicker, LastWorkoutCard, Thumb } from '@/components/workouts/exercise-picker';
import { Field, IconButton, Input } from '@/components/workouts/fields';
import { useMoveClock } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { colors, fonts, MODALITIES } from '@/theme';
import { lastWorkout } from '@/workouts/live';
import { deletePlan, savePlan, useMyPlans, usePlanDraft } from '@/workouts/plan-store';
import {
  changeExercise, exercisesFrom, freeLetter, LETTERS, MAX_PLAN_EXERCISES, MAX_PLAN_NAME, moveUp, newPlanExercise, suggestedName, type PlanExercise,
} from '@/workouts/plans';

const { color } = MODALITIES.gym;

function Stepper({ value, unit, of, onChange }: { value: number; unit: string; of: string; onChange: (n: number) => void }) {
  return (
    <View style={styles.stepper}>
      <IconButton icon="minus" label={`Menos ${unit} de ${of}`} onPress={() => onChange(value - 1)} />
      <View style={styles.value} accessible accessibilityLabel={`${value} ${unit}`}>
        <Text style={styles.number}>{value}</Text>
        <Text style={styles.unit}>{unit}</Text>
      </View>
      <IconButton icon="plus" label={`Mais ${unit} de ${of}`} onPress={() => onChange(value + 1)} />
    </View>
  );
}

/** Cria uma ficha ou, com `id`, muda uma que já existe. */
export default function EditarFichaScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const clock = useMoveClock();
  const { user } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const plans = useMyPlans(uid);
  const activities = useMyActivities(uid);
  const { ready, draft, update, clear } = usePlanDraft(uid, id ?? 'nova');
  const [state, setState] = useState<'idle' | 'saving' | 'deleting'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const all = plans.status === 'ready' ? plans.value : [];
  // Depois de salvar uma ficha nova, ela já chega na lista antes de a tela fechar.
  const saved = all.find((p) => p.id === (id ?? draft?.id));
  const letter = saved?.letter ?? freeLetter(all);
  const missing = id !== undefined && !saved;

  if (plans.status !== 'ready' || !ready || missing || !letter) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title={id ? 'Editar ficha' : 'Nova ficha'} fallback="/treinos" />
        {plans.status === 'loading' || (plans.status === 'ready' && !ready) ? (
          <ActivityIndicator style={styles.loading} color={color} />
        ) : (
          <Text style={[card.text, styles.notice]}>
            {plans.status === 'error'
              ? 'Não deu para carregar suas fichas. Confira a internet e tente de novo.'
              : missing
                ? 'Esta ficha não existe mais.'
                : `Você já tem ${LETTERS.length} fichas. Apague uma para criar outra.`}
          </Text>
        )}
      </View>
    );
  }

  const base = { id: saved?.id, name: saved?.name ?? '', exercises: saved?.exercises ?? [] };
  const { name, exercises } = draft ?? base;
  const history = activities.status === 'ready' ? activities.value : [];
  const last = exercises.length === 0 ? lastWorkout(history) : null;
  const suggestion = suggestedName(exercises);
  const full = exercises.length >= MAX_PLAN_EXERCISES;
  const busy = state !== 'idle';

  const change = (next: (list: PlanExercise[]) => PlanExercise[]) => {
    setMessage(null);
    update((d) => ({ ...d, exercises: next(d.exercises) }), base);
  };

  const save = async () => {
    // Sem rascunho não há mudança: é só voltar.
    if (!draft || !uid) return router.back();
    setState('saving');
    setMessage(null);
    try {
      await savePlan(uid, { id: draft.id, letter, name: name.trim() || suggestion || `Ficha ${letter}`, exercises }, !saved);
      // Primeiro sai da tela: sem o rascunho, ela já mostraria a próxima ficha nova.
      if (id && router.canGoBack()) router.back();
      else router.dismissTo('/treinos');
      await clear();
    } catch {
      setMessage('Não deu para salvar. A ficha continua guardada neste aparelho: confira a internet e toque em Salvar de novo.');
      setState('idle');
    }
  };

  const remove = async () => {
    if (!saved || !uid) return;
    if (!confirming) return setConfirming(true);
    setState('deleting');
    setMessage(null);
    try {
      await deletePlan(uid, saved.id);
      router.dismissTo('/treinos');
      await clear();
    } catch {
      setMessage('Não deu para apagar. Confira a internet e tente de novo.');
      setConfirming(false);
      setState('idle');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title={id ? `Editar ficha ${letter}` : `Nova ficha ${letter}`} fallback="/treinos" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Field label="Nome da ficha">
          <Input
            value={name}
            onChangeText={(text) => update((d) => ({ ...d, name: text }), base)}
            maxLength={MAX_PLAN_NAME}
            placeholder={suggestion || 'Por exemplo: Peito e tríceps'}
            accessibilityLabel="Nome da ficha"
          />
        </Field>

        {last && (
          <LastWorkoutCard title="Usar o último treino" last={last} color={color} clock={clock} onPress={() => change(() => exercisesFrom(last.activity))} />
        )}

        {exercises.map((e, i) => (
          <Animated.View
            key={e.name}
            entering={reduce ? undefined : FadeInDown.duration(260)}
            layout={reduce ? undefined : LinearTransition.duration(200)}
            style={[card.box, styles.item]}>
            <View style={styles.row}>
              <Thumb name={e.name} color={color} clock={clock} />
              <Text style={styles.name}>{e.name}</Text>
              <IconButton icon="trash-can-outline" label={`Tirar ${e.name}`} onPress={() => change((l) => l.filter((_, j) => j !== i))} />
            </View>
            <View style={styles.tools}>
              <Stepper value={e.sets} unit="séries" of={e.name} onChange={(sets) => change((l) => changeExercise(l, i, { sets }))} />
              <Stepper value={e.reps} unit="repetições" of={e.name} onChange={(reps) => change((l) => changeExercise(l, i, { reps }))} />
              {i > 0 && <IconButton icon="arrow-up" label={`Subir ${e.name}`} onPress={() => change((l) => moveUp(l, i))} />}
            </View>
          </Animated.View>
        ))}
        {exercises.length > 0 && <Text style={card.text}>A carga não precisa: no treino, ela começa no que você fez da última vez.</Text>}

        <Text style={styles.section} accessibilityRole="header">
          {exercises.length === 0 ? 'Escolher exercícios' : 'Colocar mais um'}
        </Text>
        {full ? (
          <Text style={card.text}>A ficha chegou ao limite de {MAX_PLAN_EXERCISES} exercícios.</Text>
        ) : (
          <ExercisePicker chosen={exercises.map((e) => e.name)} history={history} color={color} clock={clock} onPick={(n) => change((l) => [...l, newPlanExercise(n)])} />
        )}

        {draft && <TextButton label={id ? 'Desfazer mudanças' : 'Começar de novo'} onPress={clear} disabled={busy} />}
        {saved && id && (
          <TextButton
            label={state === 'deleting' ? 'Apagando…' : confirming ? 'Toque de novo para apagar. Seus treinos ficam.' : 'Apagar ficha'}
            onPress={remove}
            disabled={busy || demo}
          />
        )}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {(demo || message) && (
          <Text style={[card.text, !demo && styles.error]} accessibilityRole="alert">
            {demo ? 'Os dados de exemplo estão ligados: salvar está desativado.' : message}
          </Text>
        )}
        <Cta label="Salvar ficha" onPress={save} busy={state === 'saving'} disabled={exercises.length === 0 || demo || !uid || state === 'deleting'} color={color} />
      </View>
    </KeyboardAvoidingView>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 120 },
  notice: { padding: 24, textAlign: 'center' },
  content: { ...column, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 12 },
  item: { padding: 10, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  tools: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  value: { minWidth: 40, alignItems: 'center' },
  number: { fontFamily: fonts.title, fontSize: 18, lineHeight: 22, color: colors.text },
  unit: { fontFamily: fonts.body, fontSize: 11, lineHeight: 14, color: colors.textSecondary },
  section: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text, marginTop: 6 },
  error: { color: '#ff7a6b' },
  footer: { ...column, paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: colors.divider },
});
