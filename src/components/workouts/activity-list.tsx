import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useMemo, useState, type ReactElement } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withTiming } from 'react-native-reanimated';

import { Pressable } from '@/components/pressable';
import { useCard } from '@/components/profile/card';
import { modalityLabel } from '@/components/profile/modality-picker';
import { haptic } from '@/lib/haptics';
import { formatHours } from '@/profile/stats';
import type { Activity } from '@/profile/types';
import { fonts, MIN_TOUCH, themed, TIME, useTheme } from '@/theme';
import { byDate, openAtFirst, type DateGroup } from '@/workouts/by-date';
import { count } from '@/workouts/describe';
import { ActivityRow } from './activity-row';
import { toneOf } from '@/workouts/more-sports';

/** A barra dividida entre os tipos de treino daquele tempo. */
function Mix({ mix }: Pick<DateGroup, 'mix'>) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.mix} accessible accessibilityLabel={mix.map((m) => `${m.count} de ${modalityLabel(m.modality, m.sport)}`).join(', ')}>
      {mix.map((m) => (
        <View key={m.sport?.id ?? m.modality} style={[styles.part, { flex: m.count, backgroundColor: toneOf(m, theme) }]} />
      ))}
    </View>
  );
}

type RowOf = (activity: Activity, index: number, dated: boolean) => ReactElement;

/** Uma parte da lista. Tocar no nome dela abre ou fecha. */
function Group({ group, open, first, row, onToggle }: { group: DateGroup; open: boolean; first: number; row: RowOf; onToggle: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const turn = useDerivedValue(() => withTiming(open ? 1 : 0, { duration: TIME.swap }));
  const arrow = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 180}deg` }] }));
  const total = `${count(group.activities.length, 'treino', 'treinos')} · ${formatHours(group.durationS)}`;
  return (
    <View style={styles.group}>
      <Pressable
        style={({ pressed }) => [styles.head, pressed && styles.pressed]}
        onPress={() => {
          haptic.tap();
          onToggle();
        }}
        accessibilityRole="button"
        accessibilityLabel={`${group.title}. ${total}`}
        accessibilityState={{ expanded: open }}>
        <View style={styles.names}>
          <Text style={styles.title}>{group.title}</Text>
          <Text style={styles.total}>{total}</Text>
          <Animated.View style={arrow}>
            <MaterialCommunityIcons name="chevron-down" size={22} color={colors.textSecondary} />
          </Animated.View>
        </View>
        <Mix mix={group.mix} />
      </Pressable>
      {open && group.activities.map((a, i) => row(a, first + i, group.key !== 'today' && group.key !== 'yesterday'))}
    </View>
  );
}

/** Aba Atividades do Perfil, da mais nova à mais antiga, separada por data. Os meses começam fechados. No perfil de outra pessoa, `row` e `empty` são os de lá. */
export function ActivityList({ activities, now, row = (a, index, dated) => <ActivityRow key={a.id} activity={a} now={now} index={index} dated={dated} />, empty }: { activities: Activity[]; now: Date; row?: RowOf; empty?: ReactElement }) {
  const card = useCard();
  const styles = useStyles();
  const groups = useMemo(() => byDate(activities, now), [activities, now]);
  /** Só o que a pessoa mexeu: o resto segue o padrão, também quando o dia vira ou entra um treino novo. */
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  if (activities.length === 0) {
    if (empty) return empty;
    return (
      <View style={[card.box, styles.empty]}>
        <Text style={styles.emptyTitle}>Nenhum treino ainda</Text>
        <Text style={[card.text, styles.center]}>Registre o primeiro e ele aparece aqui, no gráfico e na sua sequência.</Text>
        <Pressable style={card.outline} onPress={() => router.navigate('/treinos')} accessibilityRole="button">
          <Text style={card.outlineText}>Registrar treino</Text>
        </Pressable>
      </View>
    );
  }

  const atFirst = openAtFirst(groups);
  return (
    <View style={styles.list}>
      {groups.map((g, i) => {
        const open = touched[g.key] ?? atFirst.includes(g.key);
        // As partes de cima surgem em cascata; o mês que a pessoa abre começa a dele do zero.
        const first = g.month && touched[g.key] ? 0 : groups.slice(0, i).reduce((n, x) => n + x.activities.length, 0);
        return <Group key={g.key} group={g} open={open} first={first} row={row} onToggle={() => setTouched({ ...touched, [g.key]: !open })} />;
      })}
    </View>
  );
}

const useStyles = themed(({ colors }) => ({
  list: { gap: 22 },
  group: { gap: 10 },
  head: { minHeight: MIN_TOUCH, justifyContent: 'center', gap: 8 },
  pressed: { opacity: 0.6 },
  names: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontFamily: fonts.title, fontSize: 19, lineHeight: 25, letterSpacing: -0.3, color: colors.text },
  total: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  mix: { flexDirection: 'row', gap: 3, height: 4 },
  part: { borderRadius: 2 },
  empty: { alignItems: 'center', paddingVertical: 32 },
  emptyTitle: { fontFamily: fonts.titleMedium, fontSize: 18, color: colors.text },
  center: { textAlign: 'center' },
}));
