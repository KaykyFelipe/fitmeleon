import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { LeonSpot, useLeon } from '@/components/leon/stage';
import { Pressable } from '@/components/pressable';
import type { Cue } from '@/leon/engine';
import { formatNumber } from '@/lib/format';
import { needsFromAnswers } from '@/nutrition/needs';
import { NEEDS_SOURCES } from '@/nutrition/sources';
import { ageOn, formatHeight, formatWeight } from '@/onboarding/flow';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { TextButton, type IconName } from '../controls';
import { WriteOn } from '../handwriting';
import { Reveal } from '../reveal';
import { Step, useStep } from '../step';

export function SummaryStep() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const { answers, today } = useStep();
  const [needs] = useState(() => needsFromAnswers(answers, today));
  const [open, setOpen] = useState(false);
  if (!needs) return <Step title="Tudo certo" cta="Continuar" />;
  const rows: { icon: IconName; label: string; value: string; color: string }[] = [
    { icon: 'cup-water', label: 'Água', value: `${formatNumber(needs.waterMl / 1000, 1, 1)} L`, color: modalities.run.color },
    { icon: 'food-drumstick', label: 'Proteína', value: `${needs.proteinG} g`, color: modalities.meal.color },
    { icon: 'bread-slice', label: 'Carboidratos', value: `${needs.carbsG} g`, color: colors.gold },
    { icon: 'water', label: 'Gorduras', value: `${needs.fatG} g`, color: modalities.free.color },
    { icon: 'fire', label: 'Calorias', value: `${formatNumber(needs.kcal)} kcal`, color: modalities.crossfit.color },
    { icon: 'barley', label: 'Fibras', value: `${needs.fiberG} g`, color: modalities.home.color },
    { icon: 'sleep', label: 'Sono', value: `${needs.sleepH[0]} a ${needs.sleepH[1]} h`, color: modalities.gym.color },
  ];
  const goal = answers.targetKg !== null && `${formatWeight(answers.targetKg, answers.weightUnit)} ${answers.weightUnit}`;
  const weeks = needs.weeks && `${needs.weeks} ${needs.weeks === 1 ? 'semana' : 'semanas'}`;
  const losing = needs.parts.goal < 0;
  const body = `${formatWeight(answers.weightKg, answers.weightUnit)} ${answers.weightUnit}, ${answers.heightUnit === 'cm' ? `${formatNumber(answers.heightCm / 100, 2, 2)} m` : formatHeight(answers.heightCm, 'ft')}, ${ageOn(answers.birth, today)} anos`;
  const math = [
    { label: 'Corpo em repouso', kcal: needs.parts.resting },
    { label: 'Rotina do dia', kcal: needs.parts.routine },
    { label: 'Treinos', kcal: needs.parts.training },
    { label: losing ? 'Para perder peso' : 'Para ganhar peso', kcal: needs.parts.goal },
  ].filter((m) => m.kcal !== 0);
  const cues: Cue[] = [
    { do: 'side', at: 0.2, side: -1 }, { do: 'look', at: 0.2, x: 0.7, y: 0.9 }, { do: 'face', at: 1.5, face: 'happy' }, { do: 'hop', at: 1.6, power: 0.8 }, { do: 'face', at: 2.8, face: 'calm' },
    { do: 'look', at: 2.9, x: 0.3, y: 0.7 },
  ];
  return (
    <Step
      eyebrow={!weeks ? 'Com o que você me contou' : needs.slowed ? `Em um ritmo mais seguro: ${goal} em umas ${weeks}` : `Rumo aos ${goal}, em umas ${weeks}`}
      title="Seu dia, pelo Leon"
      cta="Gostei, continuar">
      <View>
        <View style={styles.top}>
          <View style={styles.free}>
            <WriteOn text="essa parte é grátis!" size={24} color={colors.action} delay={1900} />
          </View>
          <LeonSpot size={62} cues={cues} />
        </View>
        <View style={styles.card}>
          {rows.map((r, i) => (
            <Reveal key={r.label} delay={350 + i * 110} style={[styles.row, i > 0 && styles.line]}>
              <MaterialCommunityIcons name={r.icon} size={22} color={r.color} />
              <Text style={styles.label}>{r.label}</Text>
              <Text style={styles.value}>{r.value}</Text>
            </Reveal>
          ))}
        </View>
        <Text style={styles.small}>Estimativa para adultos saudáveis, fora da gestação. Não substitui médico nem nutricionista.</Text>
        <TextButton label={open ? 'Fechar' : 'De onde vêm esses números?'} onPress={() => setOpen(!open)} />
        {open && (
          <View style={styles.sources}>
            <Text style={styles.body}>{body}</Text>
            {math.map((m, i) => (
              <View key={m.label} style={styles.part}>
                <Text style={styles.sourceText}>{m.label}</Text>
                <Text style={styles.partValue}>{`${m.kcal < 0 ? '− ' : i ? '+ ' : ''}${formatNumber(Math.abs(m.kcal))} kcal`}</Text>
              </View>
            ))}
            {NEEDS_SOURCES.map((s) => (
              <Pressable key={s.url} style={styles.source} onPress={() => void Linking.openURL(s.url).catch(() => {})} accessibilityRole="link">
                <Text style={styles.sourceText}>
                  <Text style={styles.sourceName}>{s.what}: </Text>
                  {s.name}
                </Text>
                <MaterialCommunityIcons name="open-in-new" size={16} color={colors.textSecondary} />
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </Step>
  );
}

type PlanId = 'plus' | 'pro';

/** O que cada plano vai liberar. A venda ainda não existe: a tela diz "Em breve" e nenhum botão cobra nada. */
export function PlansStep() {
  const { colors, modalities } = useTheme();
  const styles = useStyles();
  const { answers, today, tone } = useStep();
  const { act } = useLeon();
  const [plan, setPlan] = useState<PlanId>('plus');
  const [needs] = useState(() => needsFromAnswers(answers, today));
  const tints = { plus: modalities.run.color, pro: modalities.meal.color };
  const tint = tints[plan];
  const [meals, days] = [answers.meals.length, answers.days.length];
  const diet = `${meals === 1 ? 'Sua refeição' : `Suas ${meals} refeições`}${needs ? `, dentro de ${formatNumber(needs.kcal)} kcal` : ''}`;
  const gives: Record<PlanId, { icon: IconName; title: string; text: string }[]> = {
    plus: [
      { icon: 'silverware-fork-knife', title: 'Dieta montada pelo Leon', text: diet },
      { icon: 'camera-outline', title: '20 fotos do prato por mês', text: 'Ele olha a foto e soma para você' },
    ],
    pro: [
      { icon: 'silverware-fork-knife', title: 'Dieta montada pelo Leon', text: diet },
      { icon: 'dumbbell', title: 'Treino montado pelo Leon', text: days === 1 ? 'Para o seu dia de treino' : `Para os seus ${days} dias de treino` },
      { icon: 'camera-outline', title: '40 fotos do prato por mês', text: 'Ele olha a foto e soma para você' },
    ],
  };
  const pick = (to: PlanId) => {
    if (to === plan) return;
    setPlan(to);
    tone(tints[to]);
    act(
      to === 'pro'
        ? [
            { do: 'form', at: 0.15, form: 'dumbbell', face: 'focus' }, { do: 'paint', at: 0.15, color: tints.pro }, { do: 'spin', at: 0.2, time: 0.6 },
            ...[1, 1.5, 2].flatMap((at): Cue[] => [{ do: 'set', at, to: { shiftY: -40, tilt: -4 } }, { do: 'set', at: at + 0.25, to: { shiftY: 0, tilt: 0 } }]), { do: 'face', at: 2.4, face: 'happy' },
          ]
        : [{ do: 'form', at: 0.15, form: 'chameleon', face: 'happy' }, { do: 'paint', at: 0.2, color: tints.plus }, { do: 'face', at: 1.6, face: 'calm' }, { do: 'look', at: 1.6, x: 0.3, y: 0.8 }],
      true,
    );
  };
  return (
    <Step eyebrow="Se quiser ir além" title="Quer que eu faça o resto?" cta="Continuar grátis">
      <View>
        <LeonSpot size={84} cues={[{ do: 'look', x: 0.3, y: 0.8 }, { do: 'paint', at: 0.3, color: tints.plus }, { do: 'face', at: 0.9, face: 'happy' }, { do: 'face', at: 2.2, face: 'calm' }]} />
        <View style={[styles.card, styles.plan, { borderColor: tint }]}>
          <View style={styles.tabs} accessibilityRole="tablist">
            {(['plus', 'pro'] as const).map((id) => (
              <Pressable key={id} style={styles.flex} onPress={() => pick(id)} accessibilityRole="tab" aria-selected={plan === id}>
                <Animated.View style={[styles.tab, { backgroundColor: plan === id ? tints[id] : `${tints[id]}00`, transitionProperty: 'backgroundColor', transitionDuration: 220 }]}>
                  <Text style={[styles.tabText, plan === id && { color: colors.onColor }]}>{id === 'plus' ? 'Plus' : 'PRO'}</Text>
                </Animated.View>
              </Pressable>
            ))}
          </View>
          {gives[plan].map((g, i) => (
            <Reveal key={`${plan}-${g.title}`} index={i + 1} style={[styles.row, styles.give, i > 0 && styles.line]}>
              <MaterialCommunityIcons name={g.icon} size={24} color={tint} />
              <View style={styles.flex}>
                <Text style={styles.giveTitle}>{g.title}</Text>
                <Text style={styles.giveText}>{g.text}</Text>
              </View>
            </Reveal>
          ))}
          <View style={styles.soon}>
            <WriteOn text="em breve" size={24} color={tint} delay={900} />
          </View>
        </View>
      </View>
    </Step>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingRight: 8 },
  free: { flex: 1, alignItems: 'center', paddingBottom: 14 },
  card: { borderRadius: 20, borderWidth: 1.5, borderColor: colors.cardBorder, backgroundColor: colors.card, paddingHorizontal: 16, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 45 },
  line: { borderTopWidth: 1, borderTopColor: colors.divider },
  label: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.text },
  value: { fontFamily: fonts.title, fontSize: 19, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary, textAlign: 'center', marginTop: 10 },
  sources: { gap: 2 },
  body: { fontFamily: fonts.bodySemiBold, fontSize: 14, color: colors.text, marginBottom: 4 },
  part: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 28 },
  partValue: { fontFamily: fonts.title, fontSize: 15, color: colors.text },
  source: { minHeight: MIN_TOUCH, flexDirection: 'row', alignItems: 'center', gap: 8 },
  sourceText: { flex: 1, fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  sourceName: { fontFamily: fonts.bodySemiBold, color: colors.text },
  plan: { paddingTop: 12, minHeight: 300 },
  tabs: { flexDirection: 'row', borderRadius: 22, backgroundColor: colors.divider, padding: 3, marginBottom: 6 },
  tab: { minHeight: MIN_TOUCH - 4, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontFamily: fonts.title, fontSize: 16, color: colors.textSecondary },
  give: { minHeight: 62 },
  giveTitle: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  giveText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
  soon: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
}));
