import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Question } from '@/components/hold/drop';
import { Holdable } from '@/components/hold/holdable';
import { HoldMenu, useMenu, type Done, type Opened } from '@/components/hold/menu';
import type { IconName } from '@/components/onboarding/controls';
import { modalityLabel } from '@/components/profile/modality-picker';
import { Tap } from '@/components/tap';
import { notify } from '@/components/toast';
import { postAction, postWorkout } from '@/feed/open-post';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { isDemo } from '@/profile/demo';
import type { Activity } from '@/profile/types';
import { fonts, themed, useTheme, type WorkoutModality } from '@/theme';
import { activityLine, relativeDay } from '@/workouts/describe';
import { deleteWorkout } from '@/workouts/save';
import { kindOf, RUN_KINDS, type RunKind } from '@/workouts/run-kinds';
import { MORE_SPORTS, toneOf, type SportId } from '@/workouts/more-sports';

export const MODALITY_ICON: Record<WorkoutModality, IconName> = { run: 'run', gym: 'dumbbell', crossfit: 'weight-lifter', home: 'home-variant', sport: 'whistle' };
/** O ícone de um treino: o do esporte dele ou, nos quatro principais, o do tipo. */
export const iconOf = (m: WorkoutModality, sport?: { id: SportId }): IconName => (sport ? MORE_SPORTS[sport.id].icon : MODALITY_ICON[m]);

/** A atividade tem o nome do que foi feito: Caminhada, Pedalada, Futebol… */
export const activityLabel = (a: Activity) => (a.run ? RUN_KINDS[kindOf(a)].label : modalityLabel(a.modality, a.sport));

export function ModalityIcon({ modality, kind, sport, size = 52 }: { modality: WorkoutModality; kind?: RunKind; sport?: { id: SportId }; size?: number }) {
  const theme = useTheme();
  const styles = useStyles();
  const color = toneOf({ modality, sport }, theme);
  return (
    <View style={[styles.icon, { width: size, height: size, borderRadius: size * 0.27, backgroundColor: `${color}26` }]}>
      <MaterialCommunityIcons name={kind ? RUN_KINDS[kind].icon : iconOf(modality, sport)} size={size * 0.5} color={color} />
    </View>
  );
}

/** As opções de uma atividade. */
function ActivityMenu({ activity, onOpen, onLeave, onClosed, ...opened }: Opened & Done & { activity: Activity; onOpen: () => void }) {
  const { user } = useAuth();
  const menu = useMenu({ onLeave, onClosed });
  const [asking, setAsking] = useState(false);
  const { close } = menu;
  const erase = async () => {
    if (isDemo()) return notify('Os dados de exemplo estão ligados: nada é apagado.', { bad: true });
    try {
      if (user) await deleteWorkout(user.uid, activity.id);
      notify('Treino apagado');
    } catch {
      notify('Não deu para apagar. Confira a internet e tente de novo.', { bad: true });
    }
  };
  return (
    <HoldMenu
      {...opened}
      menu={menu}
      options={[
        { label: 'Ver detalhes', icon: 'chart-box-outline', onPress: () => close(onOpen) },
        { ...postAction(activity), onPress: () => close(() => postWorkout(activity)) },
        { label: 'Apagar treino', icon: 'trash-can-outline', danger: true, onPress: () => setAsking(true) },
      ]}
      open={{ label: 'Abrir o treino', onPress: onOpen }}
      question={asking ? <Question title="Apagar este treino?" text="Ele sai do gráfico, da sequência e dos recordes." yes="Apagar" danger onYes={() => close(erase)} onNo={() => close()} /> : null}
    />
  );
}

/** O desenho de uma atividade na lista. `line`: os números, quando não saem dela. */
export function ActivityLook({ activity, now, dated = true, line }: { activity: Activity; now: Date; dated?: boolean; line?: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <ModalityIcon modality={activity.modality} kind={activity.run?.kind} sport={activity.sport} />
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {activity.title || activityLabel(activity)}
        </Text>
        <Text style={styles.sub}>
          {dated ? `${activityLabel(activity)} · ${relativeDay(activity.startAt, now)}` : activityLabel(activity)}
        </Text>
        <Text style={styles.numbers} numberOfLines={1}>
          {line ?? activityLine(activity)}
        </Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textSecondary} />
    </View>
  );
}

/** Uma atividade na lista. As primeiras surgem em cascata. Segurar abre as opções. */
export function ActivityRow({ activity, now, index, dated = true }: { activity: Activity; now: Date; index: number; /** Embaixo de "Hoje" e "Ontem", o dia já está dito. */ dated?: boolean }) {
  const reduce = useReduceMotion();
  const open = () => router.push({ pathname: '/atividade/[id]', params: { id: activity.id } });
  const content = <ActivityLook activity={activity} now={now} dated={dated} />;
  return (
    <Animated.View entering={reduce || index > 8 ? undefined : FadeInDown.duration(260).delay(index * 45)}>
      <Holdable radius={18} preview={() => content} menu={(opened, done) => <ActivityMenu {...opened} {...done} activity={activity} onOpen={open} />}>
        {(row) => (
          <Tap onPress={row.tapped(open)} accessibilityHint="Segure para ver as opções">
            {content}
          </Tap>
        )}
      </Holdable>
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  icon: { alignItems: 'center', justifyContent: 'center' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: colors.cardBorder,
    backgroundColor: colors.card,
  },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bodySemiBold, fontSize: 16, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 13, color: colors.textSecondary },
  numbers: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text },
}));
