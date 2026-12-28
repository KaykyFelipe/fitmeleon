import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CountUp } from '@/components/count-up';
import { Cta, TextButton } from '@/components/onboarding/controls';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import type { Activity } from '@/profile/types';
import { fonts, themed } from '@/theme';
import { bodyPaint } from '@/workouts/body-paint';
import { sameName } from '@/workouts/catalog';
import { cardioSeconds, minutesText } from '@/workouts/cardio';
import { countSeries } from '@/workouts/combos';
import { kg, volumeKg } from '@/workouts/describe';
import { bestLoads, onlyDigits, parseNumber } from '@/workouts/form';
import { defaultTitle, MAX_MINUTES, sessionActivity, type LiveSession } from '@/workouts/live';
import { BodyMap, type BodyColors } from '../body-map';
import { Field, Input } from '../fields';

type Props = {
  session: LiveSession;
  history: Activity[];
  color: string;
  saving: boolean;
  disabled: boolean;
  message: string | null;
  onTitle: (title: string) => void;
  onMinutes: (minutes: number) => void;
  onBack: () => void;
  onSave: () => void;
  /** Salva e já abre Compartilhar treino. */
  onShare: () => void;
};

/** Fim do treino: o corpo ganha a cor do que foi feito hoje. */
export function Summary({ session, history, color, saving, disabled, message, onTitle, onMinutes, onBack, onSave, onShare }: Props) {
  const styles = useStyles();
  const card = useCard();
  const insets = useSafeAreaInsets();
  const activity = { id: session.id, ...sessionActivity(session, history) };
  const minutes = String(Math.round(activity.durationS / 60));
  /** O que está sendo digitado. Campo vazio ou fora do limite não muda a duração. */
  const [typing, setTyping] = useState<string | null>(null);
  const paint = bodyPaint([activity], activity.startAt);
  const strongest = Math.max(0.01, ...[...paint.values()].map((p) => p.level));
  const colored: BodyColors = {};
  // Aqui a força compara os músculos deste treino entre si, e não com a semana.
  for (const [m, p] of paint) colored[m] = { color, level: 0.4 + (p.level / strongest) * 0.6 };

  const best = bestLoads(history);
  const cardio = cardioSeconds(activity);
  const lifted = activity.sets.length > 0;
  const numbers = [
    ...(lifted ? [{ label: 'Volume', to: Math.round(volumeKg(activity)), format: (n: number) => kg(n) }] : []),
    { label: 'Tempo', to: Math.round(activity.durationS / 60), format: (n: number) => `${n} min` },
    ...(cardio > 0 ? [{ label: 'Cardio', to: Math.max(1, Math.round(cardio / 60)), format: (n: number) => minutesText(n * 60) }] : [{ label: 'Séries', to: countSeries(activity.sets), format: String }]),
  ];

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Treino fechado" fallback="/treinos" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text style={styles.lead}>{paint.size > 0 ? 'Olha o que você pintou hoje.' : 'Mais um treino feito.'}</Text>
        <View style={styles.body} accessible accessibilityRole="image" accessibilityLabel="Corpo com os músculos trabalhados hoje">
          <BodyMap side="front" height={270} colored={colored} cascade />
          <BodyMap side="back" height={270} colored={colored} cascade />
        </View>
        <View style={styles.numbers}>
          {numbers.map((n) => (
            <View key={n.label} style={styles.number} accessible accessibilityLabel={`${n.label}: ${n.format(n.to)}`}>
              <CountUp to={n.to} format={n.format} style={styles.value} />
              <Text style={card.text}>{n.label}</Text>
            </View>
          ))}
        </View>
        {activity.sets
          .filter((s) => s.record)
          .map((s) => (
            <View key={s.exercise} style={[card.box, styles.record]}>
              <View style={styles.flex}>
                <Text style={styles.recordName}>
                  {s.exercise}: {kg(s.weightKg)}
                </Text>
                <Text style={card.text}>{kg(s.weightKg - (best.get(sameName(s.exercise)) ?? 0))} acima do seu melhor</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Recorde</Text>
              </View>
            </View>
          ))}
        <Field label="Nome do treino">
          <Input value={session.title} onChangeText={onTitle} maxLength={60} placeholder={defaultTitle(session)} accessibilityLabel="Nome do treino" />
        </Field>
        <Field label="Duração em minutos">
          <Input
            value={typing ?? minutes}
            onChangeText={(t) => {
              const text = onlyDigits(t);
              setTyping(text);
              const n = parseNumber(text, MAX_MINUTES);
              if (n) onMinutes(n);
            }}
            onBlur={() => setTyping(null)}
            inputMode="numeric"
            maxLength={3}
            accessibilityLabel="Duração em minutos"
          />
          <Text style={card.text}>Ligou o app depois de começar? Corrija aqui.</Text>
        </Field>
        <TextButton label="Ainda não acabei" onPress={onBack} disabled={saving} />
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {message && (
          <Text style={styles.message} accessibilityRole="alert">
            {message}
          </Text>
        )}
        <Cta label="Salvar treino" onPress={onSave} busy={saving} disabled={disabled} color={color} />
        <TextButton label="Salvar e compartilhar" onPress={onShare} disabled={saving || disabled} />
      </View>
    </View>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { ...column, paddingHorizontal: 16, paddingBottom: 24, gap: 14 },
  lead: { fontFamily: fonts.body, fontSize: 16, color: colors.textSecondary, textAlign: 'center' },
  body: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  numbers: { flexDirection: 'row', justifyContent: 'space-between' },
  number: { flex: 1, alignItems: 'center' },
  value: { fontFamily: fonts.title, fontSize: 24, color: colors.text, fontVariant: ['tabular-nums'] },
  record: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, gap: 2 },
  recordName: { fontFamily: fonts.titleMedium, fontSize: 17, color: colors.text },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, backgroundColor: colors.text },
  badgeText: { fontFamily: fonts.bodySemiBold, fontSize: 13, color: colors.onColor },
  footer: { ...column, paddingHorizontal: 16, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: colors.divider },
  message: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.danger },
}));
