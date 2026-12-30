import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CommentRow } from '@/components/feed/comment-row';
import { Composer, COMPOSER_SPACE } from '@/components/feed/composer';
import { PostCard, type PostHandle } from '@/components/feed/post-card';
import { Thread } from '@/components/feed/thread';
import { BehindGlass, newTarget } from '@/components/glass';
import { useCard } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { useComments, usePost } from '@/feed/data';
import { conversation, postTone } from '@/feed/post';
import { useWriting } from '@/feed/writing';
import { useAuth } from '@/lib/auth';
import { openOnce } from '@/lib/leave';
import { useReduceMotion } from '@/lib/motion';
import { useNow } from '@/lib/now';
import { MIN_TOUCH, themed, TIME, useTheme } from '@/theme';

/** Um post aberto, com os comentários. Com `c`, a conversa a partir de um comentário: o que veio antes em cima, as respostas embaixo. */
export default function PostScreen() {
  const theme = useTheme();
  const { colors } = theme;
  const styles = useStyles();
  const card = useCard();
  const { id, c } = useLocalSearchParams<{ id: string; c?: string }>();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const { user } = useAuth();
  const uid = user?.uid;
  const post = usePost(id, uid);
  const comments = useComments(id, uid);
  const now = useNow(60_000);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const moved = useRef(false);
  const opened = useRef<PostHandle>(null);
  const [under] = useState(newTarget);
  const list = comments.status === 'ready' ? comments.value : null;
  const { above, focus, replies } = useMemo(() => conversation(list ?? [], c ?? null), [c, list]);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const found = post.status === 'ready' ? post.value : null;
  const color = found ? postTone(found.type, found.attachment, theme) : colors.action;
  const words = useWriting({ uid, postId: id, to: focus?.id ?? null, color, onSent: () => !focus && setTimeout(() => scroll.current?.scrollToEnd({ animated: !reduce }), TIME.swap) });
  if (!found) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Post" fallback="/" />
        {post.status === 'loading' ? (
          <ActivityIndicator color={colors.action} style={styles.loading} />
        ) : (
          <Text style={[card.text, styles.message]}>Este post não está mais aqui.</Text>
        )}
      </View>
    );
  }

  const row = { post: found, uid, now: new Date(now) };
  return (
    <BehindGlass>
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <ScreenHeader
          title={c ? 'Conversa' : 'Post'}
          fallback="/"
          right={
            c ? undefined : (
              <Tap style={styles.more} onPress={(e: GestureResponderEvent) => opened.current?.menu(e)} accessibilityLabel={`Opções do post de ${found.name}`}>
                <MaterialCommunityIcons name="dots-horizontal" size={23} color={colors.text} />
              </Tap>
            )
          }
        />
        {!c && <View style={styles.line} />}
        <View style={styles.flex}>
          <BehindGlass target={under}>
            <ScrollView ref={scroll} onScrollBeginDrag={() => (moved.current = true)} style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + COMPOSER_SPACE }}>
              <PostCard handle={opened} post={found} uid={uid} now={new Date(Math.max(now, found.at.getTime()))} open={!c} linked={focus !== null} onReply={() => words.field.current?.focus()} onDeleted={close} />
              {above.map((a) => (
                <CommentRow key={a.id} {...row} comment={a} linked />
              ))}
              {focus && (
                // A tela abre no comentário tocado; o que veio antes fica logo acima, para quem rolar.
                <View onLayout={(e) => !moved.current && scroll.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 64), animated: false })}>
                  <CommentRow {...row} comment={focus} focus onDeleted={close} />
                </View>
              )}
              {c && list && !focus && <Text style={[card.text, styles.center]}>Este comentário não está mais aqui.</Text>}
              <Thread
                status={comments.status}
                replies={replies}
                color={color}
                empty={focus ? 'Ninguém respondeu ainda.' : c ? null : 'Ninguém comentou ainda. Manda uma força.'}
                row={(comment, look) => <CommentRow {...row} {...look} comment={comment} />}
                onMore={(from) => router.push({ pathname: '/post/[id]', params: { id, c: from } })}
              />
            </ScrollView>
          </BehindGlass>
          <Composer
            field={words.field}
            to={focus ? { id: focus.authorId, name: focus.name, text: focus.text, isPost: false } : { id: found.authorId, name: found.name, text: found.text, isPost: true }}
            me={words.me}
            behind={under}
            color={color}
            text={words.text}
            onChange={words.change}
            onFocus={words.focus}
            busy={words.busy}
            message={words.message}
            onSend={words.send}
            onExpand={() => {
              openOnce({ pathname: '/responder/[id]', params: { id, ...(c && { c }), ...(words.body && { texto: words.text }) } });
              words.clear();
            }}
          />
        </View>
      </KeyboardAvoidingView>
    </BehindGlass>
  );
}

const useStyles = themed(({ colors }) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, minWidth: 0 },
  more: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  line: { height: StyleSheet.hairlineWidth, backgroundColor: colors.rowLine },
  loading: { marginTop: 60 },
  message: { marginTop: 48, textAlign: 'center' },
  center: { textAlign: 'center', marginTop: 28, paddingHorizontal: 16 },
}));
