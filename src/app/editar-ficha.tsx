import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Cta, TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { modalityLabel } from '@/components/profile/modality-picker';
import { ExercisePicker, LastWorkoutCard, Thumb } from '@/components/workouts/exercise-picker';
import { Field, IconButton, Input } from '@/components/workouts/fields';
import { useMoveClock } from '@/components/workouts/move-figure';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { WOD_FORMATS, type WodFormat } from '@/profile/types';
import { fonts, themed, useTheme, type WorkoutModality } from '@/theme';
import { onlyDigits } from '@/workouts/form';
import { lastWorkout } from '@/workouts/live';
import { sportOf } from '@/workouts/open-exercise';
import { deletePlan, savePlan, useMyPlans, usePlanDraft } from '@/workouts/plan-store';
import {
  canJoinUp, changeExercise, distance, dropText, exercisesFrom, freeLetter, LETTERS, MAX_PLAN_EXERCISES, MAX_PLAN_NAME, MAX_ROUNDS, moveUp, newPlanExercise, ofSport,
  removeExercise, RUN_STEPS, setTotal, stepMeters, suggestedName, toggleDrop, toggleJoin, type PlanExercise,
} from '@/workouts/plans';

/** O que muda na tela de um tipo de treino para o outro. */
const WORDS: Record<WorkoutModality, { example: string; first: string; more: string; tip: string }> = {
  gym: {
    example: 'Por exemplo: Segunda-feira, ou só A', first: 'Escolher exercícios', more: 'Colocar mais um',
    tip: 'A carga não precisa: no treino, ela começa no que você fez da última vez.',
  },
  crossfit: { example: 'Por exemplo: 21-15-9', first: 'Escolher movimentos', more: 'Colocar mais um', tip: 'Pode deixar as repetições em branco.' },
  home: { example: 'Por exemplo: Antes do banho', first: 'Escolher exercícios', more: 'Colocar mais um', tip: 'As repetições são as de cada round.' },
  run: { example: 'Por exemplo: Longão de domingo', first: 'Montar a corrida', more: 'Colocar mais uma parte', tip: 'A corrida soma todas as partes, na ordem.' },
};

/** `text` escreve o valor de outro jeito, como "1,5 km"; `onStep` diz só para que lado foi. */
function Stepper({ value, unit, of, text, onChange, onStep }: {
  value: number; unit: string; of: string; text?: string; onChange?: (n: number) => void; onStep?: (up: boolean) => void;
}) {
  const styles = useStyles();
  const go = (up: boolean) => (onStep ? onStep(up) : onChange?.(value + (up ? 1 : -1)));
  return (
    <View style={styles.stepper}>
      <IconButton icon="minus" label={`Menos ${unit} de ${of}`} onPress={() => go(false)} />
      <View style={styles.value} accessible accessibilityLabel={text ? `${unit}: ${text}` : `${value} ${unit}`}>
        <Text style={styles.number}>{text ?? value}</Text>
        <Text style={styles.unit}>{unit}</Text>
      </View>
      <IconButton icon="plus" label={`Mais ${unit} de ${of}`} onPress={() => go(true)} />
    </View>
  );
}

/** Cria uma ficha do tipo pedido ou, com `id`, muda uma que já existe. */
export default function EditarFichaScreen() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const { id, tipo } = useLocalSearchParams<{ id?: string; tipo?: string }>();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const clock = useMoveClock();
  const { user, loading } = useAuth();
  const uid = user?.uid;
  const demo = useDemo();
  const plans = useMyPlans(uid);
  const activities = useMyActivities(uid);
  const existing = plans.status === 'ready' ? plans.value.find((p) => p.id === id) : undefined;
  const modality = existing?.modality ?? sportOf(tipo);
  const { color } = modalities[modality];
  const words = WORDS[modality];
  const { ready, draft, update, clear } = usePlanDraft(uid, id ?? (modality === 'gym' ? 'nova' : `nova-${modality}`));
  const [state, setState] = useState<'idle' | 'saving' | 'deleting'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const all = plans.status === 'ready' ? ofSport(plans.value, modality) : [];
  // Depois de salvar uma ficha nova, ela já chega na lista antes de a tela fechar.
  const saved = all.find((p) => p.id === (id ?? draft?.id));
  const letter = saved?.letter ?? freeLetter(all);
  const missing = id !== undefined && !saved;

  if (plans.status !== 'ready' || !ready || missing || !letter) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title={id ? 'Editar ficha' : 'Nova ficha'} fallback="/treinos" />
        {loading || (uid && (plans.status === 'loading' || (plans.status === 'ready' && !ready))) ? (
          <ActivityIndicator style={styles.loading} color={color} />
        ) : (
          <Text style={[card.text, styles.notice]}>
            {!uid
              ? 'Entre na sua conta para criar e mudar fichas.'
              : plans.status === 'error'
                ? 'Não deu para carregar suas fichas. Confira a internet e tente de novo.'
                : missing
                  ? 'Esta ficha não existe mais.'
                  : `Você já tem ${LETTERS.length} fichas de ${modalityLabel(modality)}. Apague uma para criar outra.`}
          </Text>
        )}
      </View>
    );
  }

  const base = {
    id: saved?.id,
    name: saved?.name ?? '',
    exercises: saved?.exercises ?? [],
    format: saved?.format ?? (modality === 'crossfit' ? ('For Time' as WodFormat) : null),
    rounds: saved?.rounds ?? (modality === 'home' ? 3 : null),
  };
  const { name, exercises, format, rounds } = draft ?? base;
  const history = activities.status === 'ready' ? activities.value : [];
  const last = modality === 'gym' && exercises.length === 0 ? lastWorkout(history) : null;
  const suggestion = suggestedName(exercises, modality);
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
      await savePlan(uid, { id: draft.id, modality, letter, name: name.trim() || suggestion || `Ficha ${letter}`, exercises, format, rounds }, !saved);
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
      <ScreenHeader title={id ? 'Editar ficha' : `Nova ficha de ${modalityLabel(modality)}`} fallback="/treinos" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Field label="Nome da ficha">
          <Input
            value={name}
            onChangeText={(text) => update((d) => ({ ...d, name: text }), base)}
            maxLength={MAX_PLAN_NAME}
            placeholder={suggestion || words.example}
            accessibilityLabel="Nome da ficha"
          />
        </Field>

        {modality === 'crossfit' && (
          <Field label="Formato">
            <View style={styles.wrap}>
              {WOD_FORMATS.map((f) => (
                <Chip key={f} single label={f} selected={format === f} onPress={() => update((d) => ({ ...d, format: f }), base)} color={color} />
              ))}
            </View>
          </Field>
        )}
        {modality === 'home' && (
          <View style={[card.box, styles.rounds]}>
            <Text style={styles.name}>Quantos rounds</Text>
            <Stepper
              value={rounds ?? 1} unit="rounds" of="rounds"
              onChange={(n) => update((d) => ({ ...d, rounds: Math.min(MAX_ROUNDS, Math.max(1, n)) }), base)}
            />
          </View>
        )}

        {last && (
          <LastWorkoutCard title="Usar o último treino" last={last} color={color} clock={clock} onPress={() => change(() => exercisesFrom(last.activity))} />
        )}

        {exercises.map((e, i) => (
          <Animated.View
            key={modality === 'run' ? `${i}-${e.name}` : e.name}
            entering={reduce ? undefined : FadeInDown.duration(260)}
            layout={reduce ? undefined : LinearTransition.duration(200)}
            style={[card.box, styles.item]}>
            <View style={styles.row}>
              <Thumb name={modality === 'run' ? 'Corrida' : e.name} color={color} clock={clock} />
              <Text style={styles.name}>{e.name}</Text>
              <View style={styles.order}>
                {i > 0 && <IconButton icon="arrow-up" label={`Subir ${e.name}`} onPress={() => change((l) => moveUp(l, i))} />}
                <IconButton icon="trash-can-outline" label={`Tirar ${e.name}`} onPress={() => change((l) => removeExercise(l, i))} />
              </View>
            </View>
            <View style={styles.tools}>
              {modality === 'crossfit' && (
                <>
                  <Text style={styles.reps}>Repetições</Text>
                  <Input
                    style={styles.total}
                    value={e.reps > 0 ? String(e.reps) : ''}
                    onChangeText={(t) => change((l) => setTotal(l, i, Number(onlyDigits(t)) || 0))}
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="reps"
                    accessibilityLabel={`Repetições de ${e.name}`}
                  />
                </>
              )}
              {(modality === 'gym' || modality === 'run') && (
                <Stepper value={e.sets} unit={modality === 'run' ? 'vezes' : 'séries'} of={e.name} onChange={(sets) => change((l) => changeExercise(l, i, { sets }))} />
              )}
              {(modality === 'gym' || modality === 'home') && (
                <Stepper value={e.reps} unit="repetições" of={e.name} onChange={(reps) => change((l) => changeExercise(l, i, { reps }))} />
              )}
              {modality === 'run' && (
                <Stepper value={e.meters ?? 0} text={distance(e.meters ?? 0)} unit="distância" of={e.name} onStep={(up) => change((l) => stepMeters(l, i, up))} />
              )}
            </View>
            {modality === 'gym' && (
              <View style={[styles.wrap, styles.extras]}>
                {canJoinUp(exercises, i) && (
                  <Chip label="Bi-set com o de cima" icon="link-variant" selected={e.joined === true} onPress={() => change((l) => toggleJoin(l, i))} color={color} />
                )}
                <Chip label={dropText(e) ?? 'Drop-set'} icon="arrow-down-bold" selected={dropText(e) !== null} onPress={() => change((l) => toggleDrop(l, i))} color={color} />
              </View>
            )}
          </Animated.View>
        ))}
        {exercises.length > 0 && (
          <Text style={card.text}>{format === 'AMRAP' || format === 'EMOM' ? 'As repetições são as de cada round. Pode deixar em branco.' : words.tip}</Text>
        )}

        <Text style={styles.section} accessibilityRole="header">
          {exercises.length === 0 ? words.first : words.more}
        </Text>
        {full ? (
          <Text style={card.text}>A ficha chegou ao limite de {MAX_PLAN_EXERCISES} itens.</Text>
        ) : modality === 'run' ? (
          <View style={styles.wrap}>
            {RUN_STEPS.map((s) => (
              <Chip key={s.name} label={s.name} icon="plus" single selected={false} onPress={() => change((l) => [...l, newPlanExercise(s.name, 'run')])} color={color} />
            ))}
          </View>
        ) : (
          <>
            <ExercisePicker
              kind={modality === 'gym' ? 'gym' : 'moves'} chosen={exercises.map((e) => e.name)} history={history} color={color} clock={clock}
              onPick={(n) => change((l) => [...l, newPlanExercise(n, modality)])}
            />
            <TextButton label="Ver a biblioteca de exercícios" onPress={() => router.push({ pathname: '/exercicios', params: { esporte: modality } })} />
          </>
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

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 120 },
  notice: { padding: 24, textAlign: 'center' },
  content: { ...column, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 12 },
  item: { padding: 10, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1, fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  extras: { paddingTop: 4, paddingBottom: 2 },
  rounds: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  total: { width: 76, textAlign: 'center', fontFamily: fonts.titleMedium },
  order: { flexDirection: 'row' },
  reps: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.textSecondary, paddingLeft: 4 },
  tools: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  value: { minWidth: 52, alignItems: 'center' },
  number: { fontFamily: fonts.title, fontSize: 18, lineHeight: 22, color: colors.text },
  unit: { fontFamily: fonts.body, fontSize: 11, lineHeight: 14, color: colors.textSecondary },
  section: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text, marginTop: 6 },
  error: { color: colors.danger },
  footer: { ...column, paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: colors.divider },
}));
