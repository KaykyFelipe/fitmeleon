import { useMemo, type ComponentProps } from 'react';

import type { Attachment } from '@/feed/post';
import { useMyActivities } from '@/profile/data';
import { isDemo } from '@/profile/demo';
import type { Activity } from '@/profile/types';
import { recordsOf } from '@/workouts/records';
import { useBurned } from '@/workouts/use-burned';
import { WorkoutSheet } from './workout-sheet';

/** O treino de onde o post saiu. Nos dados de exemplo ele não guarda o post, e vale o que tem os mesmos números. */
const sourceOf = (all: Activity[], postId: string, { modality, title, durationS }: Attachment) =>
  all.find((a) => (isDemo() ? a.modality === modality && a.title === title && a.durationS === durationS : a.postId === postId));

/** Ver treino em um post da própria pessoa: mostra também as calorias e os recordes, que não estão no post e só ela vê. */
export function MyWorkoutSheet({ uid, postId, ...props }: Omit<ComponentProps<typeof WorkoutSheet>, 'own'> & { uid: string | undefined; postId: string }) {
  const { attachment } = props;
  const activities = useMyActivities(uid);
  const all = activities.status === 'ready' ? activities.value : null;
  const activity = useMemo(() => (all ? sourceOf(all, postId, attachment) : undefined), [all, attachment, postId]);
  const records = useMemo(() => (all && activity ? recordsOf(activity, all) : []), [activity, all]);
  const calories = useBurned(uid, activity);
  return <WorkoutSheet {...props} own={{ calories, records }} />;
}
