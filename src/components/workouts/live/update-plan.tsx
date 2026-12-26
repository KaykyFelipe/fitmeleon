import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Cta, TextButton, type IconName } from '@/components/onboarding/controls';
import { Pressable } from '@/components/pressable';
import { Sheet, SheetScroll } from '@/components/sheet';
import { haptic } from '@/lib/haptics';
import { useReduceMotion } from '@/lib/motion';
import { fonts, mix, STAGGER, themed, useTheme } from '@/theme';
import { comboName } from '@/workouts/combos';
import { count, joinNames } from '@/workouts/describe';
import type { LiveSession } from '@/workouts/live';
import { MAX_PLAN_EXERCISES, planChanges, updatedExercises, type Accept, type Plan, type PlanExercise } from '@/workouts/plans';
import { Thumb } from '../thumb';

type Props = {
  plan: Plan;
  session: LiveSession;
  color: string;
  /** `null` é "só por hoje": a ficha fica como está. */
  onAnswer: (exercises: PlanExercise[] | null) => void;
  onClose: () => void;
};

type Change = { key: string; label: string; detail: string; icon: IconName; art?: string[]; danger?: boolean };

/** Uma mudança: o desenho do exercício com o que acontece com ele. Com mais de uma, tocar escolhe se ela vai. */
function Card({ change: { label, detail, icon, art = [], danger }, color, on, onPress }: { change: Change; color: string; on: boolean; onPress?: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const tint = danger ? colors.danger : color;
  return (
    <Pressable
      style={[styles.card, on && { borderColor: `${tint}80`, backgroundColor: mix(tint, colors.background, 0.88) }]} onPress={onPress} disabled={!onPress}
      accessibilityRole={onPress && 'checkbox'} aria-checked={onPress && on} accessibilityLabel={`${label}, ${detail}`}>
      <View style={[styles.art, !on && styles.off]}>
        {art.length === 0 && <MaterialCommunityIcons name={icon} size={30} color={tint} />}
        {art.map((name) => (
          <Thumb key={name} name={name} color={color} />
        ))}
        {art.length > 0 && (
          <View style={[styles.badge, { backgroundColor: tint }]}>
            <MaterialCommunityIcons name={icon} size={15} color={colors.onColor} />
          </View>
        )}
      </View>
      <View style={[styles.words, !on && styles.off]}>
        <Text style={styles.label} numberOfLines={2}>
          {label}
        </Text>
        <Text style={styles.detail} numberOfLines={2}>
          {detail}
        </Text>
      </View>
      {onPress && <MaterialCommunityIcons name={on ? 'check-circle' : 'circle-outline'} size={26} color={on ? tint : colors.textSecondary} />}
    </Pressable>
  );
}

/** Fim do treino: o que foi diferente hoje pode ir para a ficha, tudo ou só uma parte. */
export function UpdatePlan({ plan, session, color, onAnswer, onClose }: Props) {
  const styles = useStyles();
  const { height } = useWindowDimensions();
  const reduce = useReduceMotion();
  const { order, joined, swapped, removed, sets, drops, added, left } = planChanges(plan, session);
  const combo = joined && comboName(joined.size);

  const changes: Change[] = [
    ...swapped.map(({ from, to }): Change => ({ key: `swapped ${from}`, label: to, detail: `no lugar de ${from.toLowerCase()}`, icon: 'swap-horizontal', art: [to] })),
    ...removed.map((name): Change => ({ key: `removed ${name}`, label: name, detail: 'sai da ficha', icon: 'minus', art: [name], danger: true })),
    ...added.map(({ name }): Change => ({ key: `added ${name}`, label: name, detail: 'entra na ficha', icon: 'plus', art: [name] })),
    ...sets.map(({ name, from, to }): Change => ({ key: `sets ${name}`, label: name, detail: `de ${from} para ${count(to, 'série', 'séries')}`, icon: to > from ? 'arrow-up' : 'arrow-down', art: [name] })),
    ...drops.map((name): Change => ({ key: `drops ${name}`, label: name, detail: 'com drop-set', icon: 'arrow-down-bold', art: [name] })),
    ...(order || joined
      ? [
          {
            key: 'order', icon: joined && !order ? (joined.how === 'new' ? 'link-variant' : 'link-variant-off') : 'swap-vertical',
            label: order ? 'Nova ordem' : (combo ?? ''),
            detail: joined ? (joined.how === 'new' ? (order ? `com ${combo?.toLowerCase()}` : 'feitos juntos') : order ? `sem ${combo?.toLowerCase()}` : 'desfeito') : 'dos exercícios',
          } satisfies Change,
        ]
      : []),
  ];
  const keys = [...new Set(changes.map((c) => c.key))];
  const [off, setOff] = useState<string[]>([]);
  const names = (kind: string, all: string[]) => all.filter((name) => !off.includes(`${kind} ${name}`));
  const accept: Accept = {
    order: !off.includes('order'),
    swapped: names('swapped', swapped.map((s) => s.from)),
    removed: names('removed', removed),
    added: names('added', added.map((e) => e.name)),
    sets: names('sets', sets.map((s) => s.name)),
    drops: names('drops', drops),
  };
  const exercises = updatedExercises(plan, session, accept);
  const toggle = (key: string) => {
    haptic.select();
    setOff(off.includes(key) ? off.filter((k) => k !== key) : [...off, key]);
  };
  const row = (key: string, i: number): ReactNode => {
    const change = changes.find((c) => c.key === key)!;
    return (
      <Animated.View key={key} entering={reduce ? undefined : FadeInDown.duration(260).delay(120 + Math.min(i, 5) * STAGGER)}>
        <Card change={change} color={color} on={!off.includes(key)} onPress={keys.length > 1 ? () => toggle(key) : undefined} />
      </Animated.View>
    );
  };

  return (
    <Sheet visible title="Atualizar a ficha?" color={color} perch onClose={onClose}>
      <SheetScroll style={{ maxHeight: height * 0.46 }} contentContainerStyle={styles.list}>
        {keys.map(row)}
      </SheetScroll>
      {left.length > 0 && (
        <Text style={styles.detail}>
          A ficha vai até {MAX_PLAN_EXERCISES} exercícios. Só no treino de hoje: {joinNames(left)}.
        </Text>
      )}
      <View style={styles.actions}>
        <Cta label={`Atualizar ${plan.name}`} onPress={() => onAnswer(exercises)} disabled={off.length === keys.length || exercises.length === 0} color={color} />
        <TextButton label="Só por hoje" onPress={() => onAnswer(null)} />
      </View>
    </Sheet>
  );
}

const useStyles = themed(({ colors }) => ({
  list: { gap: 8 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 82, paddingVertical: 5, paddingLeft: 8, paddingRight: 14, borderRadius: 24, borderCurve: 'continuous', borderWidth: 1,
    borderColor: colors.line, backgroundColor: colors.veil,
  },
  off: { opacity: 0.45 },
  art: { width: 70, height: 70, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', right: -2, bottom: 4, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, minWidth: 0, gap: 1 },
  label: { fontFamily: fonts.titleMedium, fontSize: 17, lineHeight: 22, letterSpacing: -0.2, color: colors.text },
  detail: { fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, color: colors.soft },
  actions: { gap: 4 },
}));
