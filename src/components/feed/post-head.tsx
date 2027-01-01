import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Text, View } from 'react-native';

import type { IconName } from '@/components/onboarding/controls';
import { VipSeal } from '@/components/profile/seal';
import { MODALITY_ICON } from '@/components/workouts/activity-row';
import { useOpenPerson } from '@/feed/open-person';
import { labelOf, postTone, timeAgo, type Post } from '@/feed/post';
import { fonts, type PostType, themed, useTheme } from '@/theme';
import { workoutIcon } from './workout-chip';

export const POST_ICON: Record<PostType, IconName> = { ...MODALITY_ICON, free: 'pencil', meal: 'silverware-fork-knife', progress: 'trending-up' };

/** "Caio · Corrida · 36 min": quem, o que fez e há quanto tempo, em uma linha. O post normal só diz quem e quando. */
export function PostHead({ post, now, tapped = (run) => run }: { post: Post; now: Date; tapped?: (run?: () => void) => (() => void) | undefined }) {
  const theme = useTheme();
  const { colors, lift, modalities } = theme;
  const styles = useStyles();
  const { type, attachment } = post;
  const person = useOpenPerson(post.authorId);
  const light = lift(postTone(type, attachment, theme), 0.18);
  return (
    <>
      <Text style={styles.name} numberOfLines={1} onPress={tapped(person)} suppressHighlighting>
        {post.name}
      </Text>
      <VipSeal id={post.authorId} />
      {type !== 'free' && <MaterialCommunityIcons name={attachment ? workoutIcon(attachment) : POST_ICON[type]} size={15} color={light} />}
      <Text style={[styles.kind, { color: light }]} numberOfLines={1}>
        {type !== 'free' && labelOf(type, modalities, attachment)}
        <Text style={styles.time}> · {timeAgo(post.at, now)}</Text>
      </Text>
      {post.visibility === 'followers' && <MaterialCommunityIcons name="account-multiple-outline" size={15} color={colors.textSecondary} accessibilityLabel="Só seguidores" />}
      <View style={styles.flex} />
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 16, lineHeight: 21, color: colors.text },
  kind: { flexShrink: 0, marginLeft: -2, fontFamily: fonts.bodyMedium, fontSize: 14.5, lineHeight: 21 },
  time: { fontFamily: fonts.body, color: colors.textSecondary },
}));
