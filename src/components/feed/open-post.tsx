import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { VipSeal } from '@/components/profile/seal';
import { Tap } from '@/components/tap';
import { useLike } from '@/feed/likes';
import { useOpenPerson } from '@/feed/open-person';
import { labelOf, postTone, stampOf, type Post } from '@/feed/post';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { count } from '@/workouts/describe';
import { Avatar } from './avatar';
import { FollowButton } from './follow-button';
import { Bubble, ShareUp } from './icons';
import { LikeChameleon } from './like-chameleon';
import { POST_ICON } from './post-head';
import { workoutIcon } from './workout-chip';

type Props = {
  post: Post;
  uid: string | undefined;
  onReply?: () => void;
  onShare?: () => void;
  /** Mostra o treino do post. */
  onWorkout?: () => void;
  /** A foto, o vídeo ou o mapa, na largura toda. */
  children?: ReactNode;
};

/** O post aberto: quem postou em uma linha só dele, com o Seguir na ponta; a legenda, a mídia, a hora e os botões, na largura toda. */
export function OpenPost({ post, uid, onReply, onShare, onWorkout, children }: Props) {
  const theme = useTheme();
  const { colors, lift, modalities } = theme;
  const styles = useStyles();
  const { on, toggle } = useLike({ postId: post.id, likes: post.likes }, uid);
  const [taps, setTaps] = useState(0);
  const { type, attachment } = post;
  const person = useOpenPerson(post.authorId);
  const color = postTone(type, attachment, theme);
  const light = lift(color, 0.18);
  const label = labelOf(type, modalities, attachment);
  const icon = attachment ? workoutIcon(attachment) : POST_ICON[type];
  return (
    <>
      <View style={styles.head}>
        <Avatar id={post.authorId} name={post.name} color={color} size={42} onPress={person} />
        <View style={styles.names}>
          <View style={styles.line}>
            <Text style={styles.name} numberOfLines={1} onPress={person} suppressHighlighting>
              {post.name}
            </Text>
            <VipSeal id={post.authorId} />
          </View>
          {type !== 'free' && (
            <View style={styles.line}>
              <MaterialCommunityIcons name={icon} size={14} color={light} />
              <Text style={[styles.kind, { color: light }]} numberOfLines={1}>
                {label}
              </Text>
            </View>
          )}
        </View>
        <FollowButton small id={post.authorId} name={post.name} uid={uid} />
      </View>
      {post.text !== '' && <Text style={styles.text}>{post.text}</Text>}
      {children && <View style={styles.media}>{children}</View>}
      <View style={styles.stamp}>
        <Text style={styles.stampText}>{[stampOf(post.at), post.place].filter(Boolean).join(' · ')}</Text>
        {post.visibility === 'followers' && <MaterialCommunityIcons name="account-multiple-outline" size={15} color={colors.textSecondary} accessibilityLabel="Só seguidores" />}
      </View>
      <View style={styles.actions}>
        <Tap
          style={styles.action}
          onPress={() => {
            if (!on) haptic.success();
            setTaps(taps + 1);
            toggle();
          }}
          accessibilityLabel={`${on ? 'Descurtir' : 'Curtir'}. ${count(post.likes, 'curtida', 'curtidas')}`}
          accessibilityState={{ selected: on }}>
          <LikeChameleon on={on} taps={taps} size={25} />
          <Text style={[styles.number, on && styles.lit]}>{formatNumber(post.likes)}</Text>
        </Tap>
        <Tap style={styles.action} onPress={onReply} accessibilityLabel={`Comentar. ${count(post.comments, 'comentário', 'comentários')}`}>
          <Bubble size={19} />
          {post.comments > 0 && <Text style={styles.number}>{formatNumber(post.comments)}</Text>}
        </Tap>
        {onShare && (
          <Tap style={styles.action} onPress={onShare} accessibilityLabel="Compartilhar">
            <ShareUp size={19} />
          </Tap>
        )}
        {attachment && onWorkout && (
          <Tap hitSlop={{ top: 8, bottom: 8 }} onPress={onWorkout} accessibilityLabel={`Ver treino: ${attachment.title || label}`}>
            <View style={[styles.workout, { borderColor: `${color}99` }]}>
              <MaterialCommunityIcons name={icon} size={14} color={light} />
              <Text style={[styles.workoutText, { color: light }]}>Ver treino</Text>
            </View>
          </Tap>
        )}
      </View>
    </>
  );
}

const useStyles = themed(({ colors }) => ({
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  names: { flex: 1, minWidth: 0 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 15.5, lineHeight: 20, color: colors.text },
  kind: { flexShrink: 1, fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18 },
  text: { fontFamily: fonts.body, fontSize: 16.5, lineHeight: 23, color: colors.text, marginTop: 20 },
  media: { marginTop: 20 },
  stamp: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 20 },
  stampText: { flexShrink: 1, fontFamily: fonts.body, fontSize: 14.5, lineHeight: 20, color: colors.textSecondary },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: -7, marginTop: 3, paddingRight: 7 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, height: MIN_TOUCH, paddingHorizontal: 7 },
  number: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  lit: { color: colors.text },
  workout: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 28, paddingHorizontal: 11, borderRadius: 14, borderWidth: 1 },
  workoutText: { fontFamily: fonts.bodySemiBold, fontSize: 13 },
}));
