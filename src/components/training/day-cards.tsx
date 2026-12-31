import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useConnect } from '@/components/health/connect';
import { useDaySteps, useHealthLink } from '@/lib/steps/store';
import { useEater } from '@/nutrition/diet-store';
import { demoSteps, useDemo } from '@/profile/demo';
import type { Activity } from '@/profile/types';
import { fonts, themed } from '@/theme';
import { dayId } from '@/workouts/form';
import { StepsCard, StreakMini } from './cards';
import { WaterCard } from './water';

const GAP = 12;

/** Os cards do dia, de dois em dois: um card novo entra embaixo, nunca ao lado. São os mesmos em Treinos e na Dieta. */
export function DayCards({ uid, day, now, activities, color, width, flat }: { uid: string | undefined; day: Date; now: Date; activities: Activity[]; color: string; width: number; flat?: boolean }) {
  const styles = useStyles();
  const demo = useDemo();
  const link = useHealthLink(uid);
  const connect = useConnect(uid, color);
  const steps = useDaySteps(link, day);
  const eater = useEater(uid);
  // Enquanto lê o que está ligado, o cartão espera em vez de convidar.
  const linked = link === undefined || Boolean(link?.steps);
  const id = dayId(day);
  return (
    <>
      <Text style={styles.title} accessibilityRole="header">
        Cards
      </Text>
      <View style={row.row}>
        <StepsCard key={id} steps={demo ? demoSteps(day) : linked ? steps : 'off'} color={color} onPress={() => (linked ? router.push('/configuracoes') : void connect())} flat={flat} />
        <StreakMini activities={activities} now={now} flat={flat} />
      </View>
      <View style={[row.row, row.next]}>
        <WaterCard uid={uid} day={id} goalMl={eater.status === 'ready' ? eater.value.waterMl : null} width={(width - GAP) / 2} />
      </View>
    </>
  );
}

const row = StyleSheet.create({ row: { flexDirection: 'row', gap: GAP }, next: { marginTop: GAP } });
const useStyles = themed(({ colors }) => ({
  title: { marginTop: 20, marginBottom: 9, marginLeft: 4, fontFamily: fonts.titleMedium, fontSize: 15, lineHeight: 20, color: colors.text },
}));
