import { useAuth } from '@/lib/auth';
import { useTheme } from '@/theme';
import { toneOf } from '@/workouts/more-sports';
import { useMyActivities } from './data';
import { lastToday } from './stats';

/** A cor do último treino de hoje; verde enquanto não há treino. */
export function useDayColor(): string {
  const theme = useTheme();
  const { user } = useAuth();
  const activities = useMyActivities(user?.uid);
  const last = activities.status === 'ready' ? lastToday(activities.value, new Date()) : null;
  return last ? toneOf(last, theme) : theme.colors.action;
}
