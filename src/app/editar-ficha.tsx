import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import { Capsule } from '@/components/capsule';
import { BehindGlass, newTarget } from '@/components/glass';
import type { Option } from '@/components/hold/drop';
import { afterWindow } from '@/components/hold/menu';
import { Chip, TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { modalityLabel } from '@/components/profile/modality-picker';
import { LastWorkoutCard } from '@/components/workouts/thumb';
import { Field, Input } from '@/components/workouts/fields';
import { Reorder, type Held } from '@/components/workouts/live/reorder';
import { AddPill, PILL_ROOM } from '@/components/workouts/picker/add-pill';
import { ExercisePicker } from '@/components/workouts/picker/picker';
import { amount, ExerciseRows } from '@/components/workouts/plan/exercise-rows';
import { ExerciseSheet } from '@/components/workouts/plan/exercise-sheet';
import { Stepper } from '@/components/workouts/plan/stepper';
import { useAuth } from '@/lib/auth';
import { haptic } from '@/lib/haptics';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { WOD_FORMATS, type WodFormat } from '@/profile/types';
import { fonts, themed, useTheme, type WorkoutModality } from '@/theme';
import { blockAt, blocksOf, comboName } from '@/workouts/combos';
import { lastWorkout } from '@/workouts/live';
import { openExercise, sportOf } from '@/workouts/open-exercise';
import { deletePlan, savePlan, useMyPlans, usePlanDraft } from '@/workouts/plan-store';
import {
  asPlan, canJoinIn, exercisesFrom, freeLetter, joinBlocksIn, LETTERS, MAX_PLAN_EXERCISES, MAX_PLAN_NAME, MAX_ROUNDS, moveBlockTo, newPlanExercise, ofSport, removeExercise, RUN_STEPS, suggestedName,
  together, type PlanExercise,
} from '@/workouts/plans';

/** O que muda na tela de um tipo de treino para o outro. */
const WORDS: Record<WorkoutModality, { example: string; list: string; add: string; empty: string; tip: string }> = {
  gym: {
    example: 'Por exemplo: Segunda-feira, ou só A', list: 'Exercícios', add: 'Adicionar exercícios', empty: 'Toque em quantos quiser e ponha todos de uma vez.',
    tip: 'A carga vem do seu último treino.',
  },
  crossfit: { example: 'Por exemplo: 21-15-9', list: 'Movimentos', add: 'Adicionar movimentos', empty: 'Escolha os movimentos do WOD.', tip: 'Pode deixar as repetições livres.' },
  home: { example: 'Por exemplo: Antes do banho', list: 'Exercícios', add: 'Adicionar exercícios', empty: 'Escolha o que fazer em cada round.', tip: 'As repetições são as de cada round.' },
  run: { example: 'Por exemplo: Longão de domingo', list: 'Partes da corrida', add: 'Adicionar uma parte', empty: 'Monte a corrida por partes, na ordem.', tip: 'A corrida soma todas as partes, na ordem.' },
};

/** Cria uma ficha do tipo pedido ou, com `id`, muda uma que já existe. */
export default function EditarFichaScreen() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const { id, tipo } = useLocalSearchParams<{ id?: string; tipo?: string }>();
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
  /** O exercício aberto na folha. */
  const [editing, setEditing] = useState<{ index: number; combining: boolean } | null>(null);
  const [adding, setAdding] = useState(false);
  const [behind] = useState(newTarget);
  const [held, setHeld] = useState<Held | null>(null);
  const drag = useSharedValue(0);
  const area = useRef<ComponentRef<typeof View>>(null);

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

  const remove = (i: number) => {
    setEditing(null);
    change((l) => removeExercise(l, i));
  };
  const blocks = blocksOf(exercises);
  /** Pega um exercício, ou um bi-set inteiro, para mudar de lugar. */
  const grab = (item: number, y: number) => {
    haptic.select();
    area.current?.measureInWindow((_, top) => setHeld({ item, y: y - top, released: null }));
  };
  const release = (done: boolean) => setHeld((h) => h && { ...h, released: done ? 'done' : 'canceled' });
  const place = (to: number, onto: number | null) => {
    if (!held) return;
    const from = held.item;
    setHeld(null);
    if (onto !== null) {
      haptic.success();
      change((l) => joinBlocksIn(l, from, onto));
    } else change((l) => moveBlockTo(l, from, to));
  };
  /** O mesmo que a folha e o arrastar fazem, para quem segura. */
  const optionsOf = (i: number): Option[] => {
    const at = blockAt(exercises, i);
    const joined = blocks[at].length > 1;
    return [
      { label: 'Editar', icon: 'pencil-outline', onPress: () => setEditing({ index: i, combining: false }) },
      ...(modality === 'gym' && exercises[i].minutes === undefined && exercises.filter((e) => e.minutes === undefined).length > 1 ? [{ label: joined ? 'Mudar o bi-set' : 'Fazer bi-set', icon: 'link-variant', onPress: () => setEditing({ index: i, combining: true }) } as const] : []),
      ...(joined ? [{ label: 'Deixar sozinho', icon: 'link-variant-off', onPress: () => change((l) => together(l, [i])) } as const] : []),
      ...(at > 0 ? [{ label: 'Subir', icon: 'arrow-up', onPress: () => change((l) => moveBlockTo(l, at, at - 1)) } as const] : []),
      ...(at < blocks.length - 1 ? [{ label: 'Descer', icon: 'arrow-down', onPress: () => change((l) => moveBlockTo(l, at, at + 1)) } as const] : []),
      { label: 'Tirar da ficha', icon: 'trash-can-outline', danger: true, onPress: () => remove(i) },
    ];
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

  const erase = async () => {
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
    <BehindGlass>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader
          title={id ? 'Editar ficha' : 'Nova ficha'} fallback="/treinos"
          right={<Capsule label="Salvar" onPress={save} busy={state === 'saving'} disabled={exercises.length === 0 || demo || !uid || state === 'deleting'} color={color} />}
        />
        {(demo || message) && (
          <Text style={[card.text, styles.alert, !demo && styles.error]} accessibilityRole="alert">
            {demo ? 'Os dados de exemplo estão ligados: salvar está desativado.' : message}
          </Text>
        )}
        <View ref={area} style={styles.flex} collapsable={false}>
          <BehindGlass target={behind}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} scrollEnabled={held === null}>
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
                <View>
                  <Stepper
                    title="Quantos rounds" value={rounds ?? 1}
                    onStep={(up) => update((d) => ({ ...d, rounds: Math.min(MAX_ROUNDS, Math.max(1, (d.rounds ?? 1) + (up ? 1 : -1))) }), base)}
                  />
                </View>
              )}

              {last && (
                <LastWorkoutCard title="Usar o último treino" last={last} color={color} onPress={() => change(() => asPlan(exercisesFrom(last.activity)))} />
              )}

              <View style={styles.head}>
                <Text style={styles.section} accessibilityRole="header">
                  {words.list}
                </Text>
                {exercises.length > 0 && <Text style={card.text}>{exercises.length}</Text>}
              </View>
              {exercises.length > 0 && (
                <View style={styles.rows}>
                <ExerciseRows
                  modality={modality} exercises={exercises} color={color} drag={drag} onOpen={(index) => setEditing({ index, combining: false })} options={optionsOf} onGrab={grab}
                  onRelease={release} onRemove={remove}
                />
                </View>
              )}
              {full ? (
                <Text style={card.text}>A ficha chegou ao limite de {MAX_PLAN_EXERCISES} itens.</Text>
              ) : modality === 'run' ? (
                <View style={styles.wrap}>
                  {RUN_STEPS.map((s) => (
                    <Chip key={s.name} label={s.name} icon="plus" single selected={false} onPress={() => change((l) => [...l, newPlanExercise(s.name, 'run')])} color={color} />
                  ))}
                </View>
              ) : (
                exercises.length === 0 && <Text style={card.text}>{words.empty}</Text>
              )}
              {exercises.length > 0 && (
                <Text style={card.text}>
                  {format === 'AMRAP' || format === 'EMOM' ? 'As repetições são as de cada round. Pode deixar livres.' : words.tip}
                  {blocks.length > 1 && ` Arraste pelo risco para mudar a ordem${modality === 'gym' ? '. Solte em cima de outro para fazer bi-set' : ''}.`}
                </Text>
              )}

              {draft && <TextButton label={id ? 'Desfazer mudanças' : 'Começar de novo'} onPress={clear} disabled={busy} />}
              {saved && id && (
                <TextButton
                  label={state === 'deleting' ? 'Apagando…' : confirming ? 'Toque de novo para apagar. Seus treinos ficam.' : 'Apagar ficha'}
                  onPress={erase}
                  disabled={busy || demo}
                />
              )}
            </ScrollView>
          </BehindGlass>
          {!full && modality !== 'run' && <AddPill label={words.add} color={color} target={behind} onPress={() => setAdding(true)} />}
          {held && (
            <Reorder
              blocks={blocks.map((b) => b.map((i) => exercises[i]))} note={(b) => (b.length > 1 ? comboName(b.length) : amount(modality, b[0]))} held={held}
              joinable={blocks.map((_, k) => modality === 'gym' && canJoinIn(exercises, held.item, k))} drag={drag} color={color} onDone={place}
            />
          )}
        </View>

        {adding && (
          <ExercisePicker
            title={words.add} modality={modality} kind={modality === 'gym' ? 'gym' : 'moves'} cardio={modality === 'gym'} taken={exercises.map((e) => e.name)} takenLabel="Na ficha" room={MAX_PLAN_EXERCISES - exercises.length}
            history={history}
            onAdd={(names) => {
              setAdding(false);
              change((l) => [...l, ...names.map((n) => newPlanExercise(n, modality))]);
            }}
            onClose={() => setAdding(false)}
          />
        )}
        {editing && exercises[editing.index] && (
          <ExerciseSheet
            key={editing.index} modality={modality} list={exercises} index={editing.index} combining={editing.combining} color={color} onChange={change} onRemove={() => remove(editing.index)}
            onLearn={() => {
              const { name: which } = exercises[editing.index];
              setEditing(null);
              afterWindow(() => openExercise(which));
            }}
            onClose={() => setEditing(null)}
          />
        )}
      </KeyboardAvoidingView>
    </BehindGlass>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 120 },
  notice: { padding: 24, textAlign: 'center' },
  content: { ...column, paddingHorizontal: 16, paddingTop: 4, paddingBottom: PILL_ROOM + 24, gap: 12 },
  flex: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  rows: { marginHorizontal: -16 },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4 },
  section: { fontFamily: fonts.titleMedium, fontSize: 20, color: colors.text },
  error: { color: colors.danger },
  alert: { ...column, paddingHorizontal: 16, paddingBottom: 10 },
}));
