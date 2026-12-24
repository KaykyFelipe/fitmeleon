import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { IconName } from '@/components/onboarding/controls';
import { modalityLabel } from '@/components/profile/modality-picker';
import { useReduceMotion } from '@/lib/motion';
import type { Activity } from '@/profile/types';
import { fonts, themed, useTheme, type WorkoutModality } from '@/theme';
import { activityLine, relativeDay } from '@/workouts/describe';
import { kindOf, RUN_KINDS, type RunKind } from '@/workouts/run-kinds';

export const MODALITY_ICON: Record<WorkoutModality, IconName> = { run: 'run', gym: 'dumbbell', crossfit: 'weight-lifter', home: 'home-variant' };

/** Na área de Corrida, a atividade tem o nome do tipo dela: Caminhada, Pedalada… */
export const activityLabel = (a: Activity) => (a.run ? RUN_KINDS[kindOf(a)].label : modalityLabel(a.modality));

export function ModalityIcon({ modality, kind, size = 52 }: { modality: WorkoutModality; kind?: RunKind; size?: number }) {
  const { modalities } = useTheme();
  const styles = useStyles();
  const { color } = modalities[modality];
  return (
    <View style={[styles.icon, { width: size, height: size, borderRadius: size * 0.27, backgroundColor: `${color}26` }]}>
      <MaterialCommunityIcons name={kind ? RUN_KINDS[kind].icon : MODALITY_ICON[modality]} size={size * 0.5} color={color} />
    </View>
  );
}

/** Uma atividade na lista. As primeiras surgem em cascata. */
export function ActivityRow({ activity, now, index }: { activity: Activity; now: Date; index: number }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduce = useReduceMotion();
  return (
    <Animated.View entering={reduce || index > 8 ? undefined : FadeInDown.duration(260).delay(index * 45)}>
      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        onPress={() => router.push({ pathname: '/atividade/[id]', params: { id: activity.id } })}
        accessibilityRole="button">
        <ModalityIcon modality={activity.modality} kind={activity.run?.kind} />
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            {activity.title || activityLabel(activity)}
          </Text>
          <Text style={styles.sub}>
            {activityLabel(activity)} · {relativeDay(activity.startAt, now)}
          </Text>
          <Text style={styles.numbers} numberOfLines={1}>
            {activityLine(activity)}
          </Text>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
      </Pressable>
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  icon: { alignItems: 'center', justifyContent: 'center' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  pressed: { opacity: 0.7 },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  numbers: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
}));
