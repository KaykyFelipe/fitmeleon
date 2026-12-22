import { useAuth } from '@/lib/auth';
import { colors, MODALITIES } from '@/theme';
import { useMyActivities } from './data';
import { todayModality } from './stats';

/** A cor do último treino de hoje; verde enquanto não há treino. */
export function useDayColor(): string {
  const { user } = useAuth();
  const activities = useMyActivities(user?.uid);
  const modality = activities.status === 'ready' ? todayModality(activities.value, new Date()) : null;
  return modality ? MODALITIES[modality].color : colors.action;
}
