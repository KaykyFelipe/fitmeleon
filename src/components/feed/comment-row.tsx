import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Tap } from '@/components/tap';
import { removeComment } from '@/feed/data';
import { useLike } from '@/feed/likes';
import { timeAgo, type Comment, type Post } from '@/feed/post';
import { haptic } from '@/lib/haptics';
import { isDemo } from '@/profile/demo';
import { colors, fonts, MIN_TOUCH } from '@/theme';
import { count } from '@/workouts/describe';
import { Avatar, AVATAR } from './avatar';
import type { Spot } from './balloon';
import { Bubble } from './icons';
import { LikeChameleon } from './like-chameleon';
import { PostMenu } from './post-menu';

type Props = {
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
  onDeleted?: () => void;
};

/** Um comentário, com as mesmas ações de um post: curtir, responder e abrir a conversa dele. */
export function CommentRow({ comment, post, uid, now, linked = false, focus = false, lost = false, onDeleted }: Props) {
  const me = isDemo() ? 'eu' : uid;
  const mine = comment.authorId === me;
  const { on, toggle } = useLike({ postId: post.id, commentId: comment.id, likes: comment.likes }, uid);
  const [taps, setTaps] = useState(0);
  const [menu, setMenu] = useState<Spot | null>(null);
  const show = focus ? undefined : () => router.push({ pathname: '/post/[id]', params: { id: post.id, c: comment.id } });
  const at = new Date(Math.max(now.getTime(), comment.at.getTime()));
  const hold = (e: { nativeEvent: { pageX: number; pageY: number } }) => {
    haptic.tap();
    setMenu({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY });
  };
  return (
    <>
      <Pressable style={({ pressed }) => [styles.row, !linked && styles.end, pressed && show && styles.pressed]} onPress={show} onLongPress={hold} accessible={false}>
        <View style={styles.side}>
          <Avatar name={comment.name} />
          {linked && <View style={styles.link} />}
        </View>
        <View style={styles.content}>
          <View style={styles.head}>
            <Text style={styles.name} numberOfLines={1}>
              {comment.name}
              <Text style={styles.time}> · {timeAgo(comment.at, at)}</Text>
            </Text>
            <View style={styles.flex} />
            <Tap style={styles.more} onPress={(e) => setMenu({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })} accessibilityLabel={`Opções do comentário de ${comment.name}`}>
              <MaterialCommunityIcons name="dots-horizontal" size={21} color={colors.textSecondary} />
            </Tap>
          </View>
          <Pressable onPress={show} onLongPress={hold} disabled={!show} accessibilityRole={show ? 'button' : 'text'} accessibilityHint={show && 'Abre as respostas'}>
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
              {comment.likes > 0 && <Text style={[styles.actionText, on && styles.lit]}>{comment.likes.toLocaleString('pt-BR')}</Text>}
            </Tap>
            <Tap
              style={styles.action}
              hitSlop={3}
              onPress={() => router.push({ pathname: '/responder/[id]', params: { id: post.id, c: comment.id } })}
              accessibilityLabel={`Responder a ${comment.name}. ${count(comment.replies, 'resposta', 'respostas')}`}>
              <Bubble size={16.5} />
              {comment.replies > 0 && <Text style={styles.actionText}>{comment.replies.toLocaleString('pt-BR')}</Text>}
            </Tap>
          </View>
        </View>
      </Pressable>
      {menu && (uid || isDemo()) && (
        <PostMenu
          spot={menu}
          target={{ postId: post.id, commentId: comment.id, authorId: comment.authorId, name: comment.name }}
          uid={uid ?? ''}
          mine={mine}
          canDelete={mine || post.authorId === me}
          onClose={() => setMenu(null)}
          onDelete={async () => {
            await removeComment(post.id, comment);
            onDeleted?.();
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 10, paddingHorizontal: 10, paddingTop: 12, width: '100%', maxWidth: 560, alignSelf: 'center' },
  end: { borderBottomWidth: 1, borderBottomColor: '#2b2f34' },
  pressed: { backgroundColor: '#121416' },
  side: { width: AVATAR, alignItems: 'center' },
  /** Desce até encostar na foto de quem respondeu, que começa 12 pontos abaixo. */
  link: { flex: 1, width: 2, borderRadius: 1, marginTop: 5, marginBottom: -8, backgroundColor: '#3a3e44' },
  content: { flex: 1, minWidth: 0 },
  head: { flexDirection: 'row', alignItems: 'center', height: 21 },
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
});
