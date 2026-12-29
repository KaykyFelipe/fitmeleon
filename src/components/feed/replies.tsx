import { Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useComments } from '@/feed/data';
import { conversation, postTone, type Post } from '@/feed/post';
import { fonts, themed, TIME, useTheme } from '@/theme';
import { AVATAR } from './avatar';
import { CommentBody } from './comment-body';

/** Quantas respostas cabem no cartão levantado antes de ele virar uma tela. */
const FEW = 2;

/** As primeiras respostas de um post ou comentário, dentro do cartão levantado. Enquanto chegam, o lugar delas já aparece. */
export function Replies({ post, uid, now, to = null }: { post: Post; uid: string | undefined; now: Date; to?: string | null }) {
  const theme = useTheme();
  const { lift } = theme;
  const styles = useStyles();
  const comments = useComments(post.id, uid);
  if (comments.status === 'error') return null;
  if (comments.status === 'loading') {
    return (
      <View style={styles.empty}>
        <View style={styles.face} />
        <View style={styles.lines}>
          {[0.4, 0.9, 0.65].map((w) => (
            <View key={w} style={[styles.line, { width: `${w * 100}%` }]} />
          ))}
        </View>
      </View>
    );
  }
  const { replies } = conversation(comments.value, to);
  const rest = replies.length - FEW;
  return (
    <Animated.View entering={FadeIn.duration(TIME.fade)}>
      {replies.slice(0, FEW).map(({ comment }, i) => (
        <CommentBody key={comment.id} comment={comment} post={post} uid={uid} now={now} linked={i < Math.min(replies.length, FEW) - 1} last />
      ))}
      {rest > 0 && <Text style={[styles.rest, { color: lift(postTone(post.type, post.attachment, theme), 0.18) }]}>{rest === 1 ? 'Mais 1 resposta' : `Mais ${rest} respostas`}</Text>}
    </Animated.View>
  );
}

const useStyles = themed(({ colors }) => ({
  empty: { flexDirection: 'row', gap: 10, paddingHorizontal: 10, paddingVertical: 12 },
  face: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2, backgroundColor: colors.glass },
  lines: { flex: 1, gap: 9, paddingTop: 5 },
  line: { height: 9, borderRadius: 5, backgroundColor: colors.glass },
  rest: { fontFamily: fonts.bodyMedium, fontSize: 14.5, lineHeight: 20, paddingLeft: AVATAR + 20, paddingBottom: 14 },
}));
