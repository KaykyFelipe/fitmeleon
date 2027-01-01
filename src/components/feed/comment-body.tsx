import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Text, View, type GestureResponderEvent } from 'react-native';

import { Pressable } from '@/components/pressable';
import { VipSeal } from '@/components/profile/seal';
import { Tap } from '@/components/tap';
import { useLike } from '@/feed/likes';
import { useOpenPerson } from '@/feed/open-person';
import { timeAgo, type Comment, type Post } from '@/feed/post';
import { formatNumber } from '@/lib/format';
import { haptic } from '@/lib/haptics';
import { fonts, MIN_TOUCH, themed, useTheme } from '@/theme';
import { count } from '@/workouts/describe';
import { Avatar, AVATAR } from './avatar';
import { Bubble } from './icons';
import { LikeChameleon } from './like-chameleon';

export type CommentProps = {
  comment: Comment;
  post: Post;
  uid: string | undefined;
  now: Date;
  /** Continua no de baixo: a linha liga os dois, e não há divisão entre eles. */
  linked?: boolean;
  /** É dele que a tela trata: letra maior, e tocar não abre nada. */
  focus?: boolean;
  /** O comentário que ele respondia não está mais na conversa. */
  lost?: boolean;
};

type BodyProps = CommentProps & {
  /** Sem divisão embaixo: é o cartão levantado. */
  last?: boolean;
  tapped?: (run?: () => void) => (() => void) | undefined;
  onMenu?: (e: GestureResponderEvent) => void;
  onOpen?: () => void;
  onReply?: () => void;
};

/** O desenho do comentário. A lista e o cartão levantado mostram o mesmo. */
export function CommentBody({ comment, post, uid, now, linked = false, focus = false, lost = false, last = false, tapped = (run) => run, onMenu, onOpen, onReply }: BodyProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const { on, toggle } = useLike({ postId: post.id, commentId: comment.id, likes: comment.likes }, uid);
  const [taps, setTaps] = useState(0);
  const person = useOpenPerson(comment.authorId);
  const at = new Date(Math.max(now.getTime(), comment.at.getTime()));
  return (
    <Pressable style={({ pressed }) => [styles.row, !linked && !last && styles.end, pressed && onOpen && styles.pressed]} onPress={tapped(onOpen)} accessible={false}>
      <View style={styles.side}>
        <Avatar id={comment.authorId} name={comment.name} onPress={tapped(person)} />
        {linked && <View style={styles.link} />}
      </View>
      <View style={styles.content}>
        <View style={styles.head}>
          <Text style={styles.name} numberOfLines={1} onPress={tapped(person)} suppressHighlighting>
            {comment.name}
          </Text>
          <VipSeal id={comment.authorId} />
          <Text style={styles.time}> · {timeAgo(comment.at, at)}</Text>
          <View style={styles.flex} />
          <Tap style={styles.more} onPress={onMenu} accessibilityLabel={`Opções do comentário de ${comment.name}`}>
            <MaterialCommunityIcons name="dots-horizontal" size={21} color={colors.textSecondary} />
          </Tap>
        </View>
        <Pressable onPress={tapped(onOpen)} disabled={!onOpen} accessibilityRole={onOpen ? 'button' : 'text'} accessibilityHint={onOpen && 'Abre as respostas'}>
          {lost && <Text style={styles.lost}>A mensagem respondida não está mais aqui</Text>}
          <Text style={[styles.text, focus && styles.large]}>{comment.text}</Text>
        </Pressable>
        <View style={styles.actions}>
          <Tap
            style={styles.action}
            hitSlop={3}
            onPress={() => {
              if (!on) haptic.success();
              setTaps(taps + 1);
              toggle();
            }}
            accessibilityLabel={`${on ? 'Descurtir' : 'Curtir'} o comentário de ${comment.name}. ${count(comment.likes, 'curtida', 'curtidas')}`}
            accessibilityState={{ selected: on }}>
            <LikeChameleon on={on} taps={taps} size={21} />
            {comment.likes > 0 && <Text style={[styles.actionText, on && styles.lit]}>{formatNumber(comment.likes)}</Text>}
          </Tap>
          <Tap
            style={styles.action}
            hitSlop={3}
            onPress={onReply}
            accessibilityLabel={`Responder a ${comment.name}. ${count(comment.replies, 'resposta', 'respostas')}`}>
            <Bubble size={16.5} />
            {comment.replies > 0 && <Text style={styles.actionText}>{formatNumber(comment.replies)}</Text>}
          </Tap>
        </View>
      </View>
    </Pressable>
  );
}

const useStyles = themed(({ colors }) => ({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 10, paddingHorizontal: 10, paddingTop: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  end: { borderBottomWidth: 1, borderBottomColor: colors.rowLine },
  pressed: { backgroundColor: colors.pressed },
  side: { width: AVATAR, alignItems: 'center' },
  /** Desce até encostar na foto de quem respondeu, que começa 12 pontos abaixo. */
  link: { flex: 1, width: 2, borderRadius: 1, marginTop: 5, marginBottom: -8, backgroundColor: colors.thread },
  content: { flex: 1, minWidth: 0 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 21 },
  name: { flexShrink: 1, fontFamily: fonts.bodySemiBold, fontSize: 15.5, lineHeight: 21, color: colors.text },
  time: { fontFamily: fonts.body, color: colors.textSecondary },
  more: { width: MIN_TOUCH, height: MIN_TOUCH, marginVertical: -12, marginRight: -11, alignItems: 'center', justifyContent: 'center' },
  lost: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: colors.textSecondary },
  text: { fontFamily: fonts.body, fontSize: 15.5, lineHeight: 21, color: colors.text, marginTop: 1 },
  large: { fontSize: 18, lineHeight: 25 },
  actions: { flexDirection: 'row', alignItems: 'center', marginLeft: -7, gap: 6 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 40, paddingHorizontal: 7 },
  actionText: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  lit: { color: colors.text },
}));
