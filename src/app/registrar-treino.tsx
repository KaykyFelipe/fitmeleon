import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, Cta, Segmented, TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Toggle } from '@/components/toggle';
import { ExercisesEditor } from '@/components/workouts/exercises-editor';
import { Field, Input } from '@/components/workouts/fields';
import { MovesEditor } from '@/components/workouts/moves-editor';
import { useAuth } from '@/lib/auth';
import { useKeyboardOpen } from '@/lib/use-keyboard-open';
import { useMyActivities } from '@/profile/data';
import { useDemo } from '@/profile/demo';
import { celebrate } from '@/profile/streak-show';
import { WOD_FORMATS, type WodFormat } from '@/profile/types';
import { shareAfter } from '@/share/open';
import { fonts, themed, useTheme } from '@/theme';
import { relativeDay } from '@/workouts/describe';
import { dayId, formProblem, hasContent, MANUAL, onlyDigits, toActivity, type ManualModality } from '@/workouts/form';
import { saveWorkout, useWorkoutDraft } from '@/workouts/save';

const TEXTS: Record<ManualModality, { header: string; title: string; placeholder: string }> = {
  gym: { header: 'Treino de musculação', title: 'Nome do treino', placeholder: 'Ex.: Costas e bíceps' },
  crossfit: { header: 'WOD', title: 'Nome do WOD', placeholder: 'Ex.: Fran' },
  home: { header: 'Treino em casa', title: 'Nome do treino', placeholder: 'Ex.: 5 rounds na sala' },
};

const RESULT: Record<WodFormat, string> = {
  'For Time': 'Tempo. Ex.: 8:42',
  AMRAP: 'Rounds e repetições. Ex.: 12 + 5',
  EMOM: 'Ex.: completei os 12 min',
  Outro: 'Como você terminou',
};

const DURATIONS = ['30', '45', '60', '90'];

export default function RegistrarTreinoScreen() {
  const { modalities } = useTheme();
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tipo?: string }>();
  const modality = MANUAL.find((m) => m === params.tipo) ?? 'gym';
  const color = modalities[modality].color;
  const texts = TEXTS[modality];

  const { user } = useAuth();
  const demo = useDemo();
  const activities = useMyActivities(user?.uid);
  const history = activities.status === 'ready' ? activities.value : [];
  const { form, update, clear } = useWorkoutDraft(user?.uid, modality);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - i));

  const change: typeof update = (patch) => {
    setMessage(null);
    setClearing(false);
    update(patch);
  };

  const typing = useKeyboardOpen();

  const save = async (sharing: boolean) => {
    if (!form || !user) return;
    const problem = formProblem(form);
    if (problem) {
      setMessage(problem);
      return;
    }
    setSaving(true);
    try {
      const saved = toActivity(form, history, new Date());
      await saveWorkout(user.uid, form.id, saved);
      await clear();
      const next = sharing ? shareAfter(form.id) : { pathname: '/perfil', params: { aba: 'Atividades', vez: String(Date.now()) } } as const;
      // Sem a lista de treinos carregada, não dá para saber o que este acendeu.
      if (activities.status !== 'ready' || !celebrate(history, { id: form.id, ...saved }, next)) router.dismissTo(next);
    } catch {
      setMessage('Não deu para salvar. O treino continua guardado neste aparelho: confira a internet e toque em Salvar de novo.');
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title={texts.header} />
      {!form ? (
        <ActivityIndicator style={styles.loading} color={color} />
      ) : (
        <>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <Field label={texts.title}>
              <Input
                value={form.title}
                onChangeText={(title) => change({ title })}
                maxLength={60}
                placeholder={texts.placeholder}
                accessibilityLabel={texts.title}
              />
            </Field>

            <Field label="Quando foi">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.chips}>
                {days.map((d) => (
                  <Chip key={dayId(d)} single label={relativeDay(d, now)} selected={form.day === dayId(d)} onPress={() => change({ day: dayId(d) })} color={color} />
                ))}
              </ScrollView>
            </Field>

            <Field label="Quanto durou, em minutos">
              <View style={styles.duration}>
                <Input
                  style={styles.minutes}
                  value={form.minutes}
                  onChangeText={(t) => change({ minutes: onlyDigits(t) })}
                  inputMode="numeric"
                  maxLength={3}
                  placeholder="min"
                  accessibilityLabel="Duração em minutos"
                />
                {DURATIONS.map((m) => (
                  <Chip key={m} single label={m} selected={form.minutes === m} onPress={() => change({ minutes: m })} color={color} />
                ))}
              </View>
            </Field>

            {modality === 'gym' && (
              <ExercisesEditor value={form.exercises} onChange={(exercises) => change({ exercises })} history={history} color={color} />
            )}

            {modality === 'crossfit' && (
              <Field label="Formato">
                <View style={styles.wrap}>
                  {WOD_FORMATS.map((f) => (
                    <Chip key={f} single label={f} selected={form.format === f} onPress={() => change({ format: f })} color={color} />
                  ))}
                </View>
              </Field>
            )}

            {modality !== 'gym' && (
              <MovesEditor
                title={modality === 'crossfit' ? 'Movimentos' : 'Exercícios'}
                value={form.moves}
                onChange={(moves) => change({ moves })}
                history={history}
                color={color}
              />
            )}

            {modality === 'crossfit' && (
              <>
                <Field label="Resultado">
                  <Input
                    value={form.result}
                    onChangeText={(result) => change({ result })}
                    maxLength={40}
                    placeholder={RESULT[form.format]}
                    accessibilityLabel="Resultado"
                  />
                </Field>
                <Segmented
                  options={[{ value: 'rx', label: 'RX' }, { value: 'adaptado', label: 'Adaptado' }]}
                  value={form.rx ? 'rx' : 'adaptado'}
                  onChange={(v) => change({ rx: v === 'rx' })}
                />
                <View style={[card.box, styles.record]}>
                  <Text style={styles.recordText}>Foi meu recorde nesse WOD</Text>
                  <Toggle value={form.record} onValueChange={(record) => change({ record })} accessibilityLabel="Foi meu recorde nesse WOD" />
                </View>
              </>
            )}

            {modality === 'home' && (
              <Field label="Rounds, se você contou">
                <Input
                  value={form.rounds}
                  onChangeText={(t) => change({ rounds: onlyDigits(t) })}
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="rounds"
                  accessibilityLabel="Rounds"
                />
              </Field>
            )}

            {modality === 'home' && (
              <Field label="Calorias, se você souber">
                <Input
                  value={form.calories}
                  onChangeText={(t) => change({ calories: onlyDigits(t) })}
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="kcal"
                  accessibilityLabel="Calorias"
                />
              </Field>
            )}

            {hasContent(form) && (
              <TextButton
                label={clearing ? 'Toque de novo para apagar tudo' : 'Limpar e começar de novo'}
                onPress={() => {
                  setMessage(null);
                  setClearing(!clearing);
                  if (clearing) clear();
                }}
                disabled={saving}
              />
            )}
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
            {message && (
              <Text style={styles.message} accessibilityRole="alert">
                {message}
              </Text>
            )}
            {demo && <Text style={card.text}>Os dados de exemplo estão ligados: salvar está desativado.</Text>}
            <Cta label="Salvar treino" onPress={() => save(false)} busy={saving} disabled={demo || !user} color={color} />
            {/* Com o teclado aberto, o espaço é do formulário. */}
            {!typing && <TextButton label="Salvar e compartilhar" onPress={() => save(true)} disabled={saving || demo || !user} />}
          </View>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  loading: { marginTop: 120 },
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, gap: 18, width: '100%', maxWidth: 560, alignSelf: 'center' },
  chips: { gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  duration: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  minutes: { flex: 1, minWidth: 0, textAlign: 'center', fontFamily: fonts.titleMedium },
  record: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  recordText: { flex: 1, fontFamily: fonts.bodySemiBold, fontSize: 15, color: colors.text },
  footer: {
    paddingHorizontal: 16, paddingTop: 12, gap: 10, width: '100%', maxWidth: 560, alignSelf: 'center',
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider,
  },
  message: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.danger },
}));
