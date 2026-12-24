import { router } from 'expo-router';

import { removeComment } from '@/feed/data';
import { isDemo } from '@/profile/demo';
import { useTheme } from '@/theme';
import { CommentBody, type CommentProps } from './comment-body';
import { Held } from './held';
import { Replies } from './replies';

/** Um comentário, com as mesmas ações de um post: curtir, responder, abrir a conversa dele e segurar para ver as opções. */
export function CommentRow({ comment, post, uid, now, linked = false, focus = false, lost = false, onDeleted }: CommentProps & { onDeleted?: () => void }) {
  const { modalities } = useTheme();
  const me = isDemo() ? 'eu' : uid;
  const mine = comment.authorId === me;
  const show = focus ? undefined : () => router.push({ pathname: '/post/[id]', params: { id: post.id, c: comment.id } });
  const look = { comment, uid, now, post };
  return (
    <Held
      target={{ postId: post.id, commentId: comment.id, authorId: comment.authorId, name: comment.name }}
      uid={uid}
      mine={mine}
      canDelete={mine || post.authorId === me}
      color={modalities[post.type].color}
      preview={() => (
        <>
          <CommentBody {...look} focus={focus} lost={lost} linked={comment.replies > 0} last />
          {comment.replies > 0 && <Replies post={post} uid={uid} now={now} to={comment.id} />}
        </>
      )}
      onOpen={show}
      remove={() => removeComment(post.id, comment)}
      onDeleted={onDeleted}>
      {({ menu, tapped }) => (
        <CommentBody
          {...look}
          linked={linked}
          focus={focus}
          lost={lost}
          tapped={tapped}
          onMenu={menu}
          onOpen={show}
          onReply={() => router.push({ pathname: '/responder/[id]', params: { id: post.id, c: comment.id } })}
        />
      )}
    </Held>
  );
}
