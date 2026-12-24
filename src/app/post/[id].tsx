import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AVATAR } from '@/components/feed/avatar';
import { CommentRow } from '@/components/feed/comment-row';
import { PostCard } from '@/components/feed/post-card';
import { card } from '@/components/profile/card';
import { ScreenHeader } from '@/components/profile/screen-header';
import { Tap } from '@/components/tap';
import { useAuthor } from '@/feed/author';
import { addComment, useComments, usePost } from '@/feed/data';
import { conversation, MAX_COMMENT } from '@/feed/post';
import { useAuth } from '@/lib/auth';
import { useReduceMotion } from '@/lib/motion';
import { useNow } from '@/lib/now';
import { useKeyboardOpen } from '@/lib/use-keyboard-open';
import { useDemo } from '@/profile/demo';
import { colors, fonts, MIN_TOUCH, mix, MODALITIES } from '@/theme';

/** Um post aberto, com os comentários. Com `c`, a conversa a partir de um comentário: o que veio antes em cima, as respostas embaixo. */
export default function PostScreen() {
  const { id, c } = useLocalSearchParams<{ id: string; c?: string }>();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const typing = useKeyboardOpen();
  const { user } = useAuth();
  const demo = useDemo();
  const uid = user?.uid;
  const author = useAuthor(uid);
  const post = usePost(id, uid);
  const comments = useComments(id, uid);
  const now = useNow(60_000);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const moved = useRef(false);
  const list = comments.status === 'ready' ? comments.value : null;
  const { above, focus, replies } = useMemo(() => conversation(list ?? [], c ?? null), [c, list]);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const found = post.status === 'ready' ? post.value : null;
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

  const { color } = MODALITIES[found.type];
  const body = text.trim();
  const send = async () => {
    if (!body || busy || (!uid && !demo)) return;
    setBusy(true);
    setFailed(false);
    try {
      // O comentário aparece na hora: o campo já esvazia, e o texto volta se não gravar.
      setText('');
      await addComment(uid ?? '', id, focus?.id ?? null, author.name, body);
    } catch {
      setText(body);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const row = { post: found, uid, now: new Date(now) };
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <ScreenHeader title={c ? 'Conversa' : 'Post'} fallback="/" />
      <ScrollView ref={scroll} onScrollBeginDrag={() => (moved.current = true)} style={styles.flex} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <PostCard post={found} uid={uid} now={new Date(Math.max(now, found.at.getTime()))} open={!c} linked={focus !== null} onDeleted={close} />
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
        <View style={styles.comments}>
          {comments.status === 'loading' && <ActivityIndicator color={color} />}
          {comments.status === 'error' && <Text style={card.text}>Não deu para carregar os comentários. Confira a internet.</Text>}
          {comments.status === 'ready' && replies.length === 0 && (!c || focus) && (
            <Text style={[card.text, styles.center]}>{focus ? 'Ninguém respondeu ainda.' : 'Ninguém comentou ainda. Manda uma força.'}</Text>
          )}
          {replies.map(({ comment, next, more, lost }, i) => (
            <Animated.View key={comment.id} entering={reduce || i > 8 ? undefined : FadeInDown.duration(240).delay(i * 40)}>
              <CommentRow {...row} comment={comment} linked={next !== null} lost={lost} />
              {next && <CommentRow {...row} comment={next} linked={more > 0} />}
              {next && more > 0 && (
                <Tap style={styles.moreReplies} onPress={() => router.push({ pathname: '/post/[id]', params: { id, c: comment.id } })}>
                  <View style={styles.dots}>
                    {[0, 1, 2].map((d) => (
                      <View key={d} style={styles.dot} />
                    ))}
                  </View>
                  <Text style={[styles.moreText, { color: mix(color, '#ffffff', 0.18) }]}>{more === 1 ? 'Ver mais 1 resposta' : `Ver mais ${more} respostas`}</Text>
                </Tap>
              )}
            </Animated.View>
          ))}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: typing ? 10 : insets.bottom + 10 }]}>
        {failed && <Text style={[card.text, styles.failed]}>O comentário não saiu. Confira a internet e tente de novo.</Text>}
        <View style={styles.write}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            maxLength={MAX_COMMENT}
            multiline
            placeholder={focus ? `Responda a ${focus.name}` : 'Escreva um comentário'}
            placeholderTextColor={colors.textSecondary}
            selectionColor={color}
            cursorColor={color}
            accessibilityLabel="Comentário"
          />
          <Tap style={[styles.send, { backgroundColor: body ? color : colors.cardBorder }]} onPress={send} disabled={!body || busy} accessibilityLabel="Enviar comentário">
            {busy ? <ActivityIndicator color={colors.onColor} /> : <MaterialCommunityIcons name="arrow-up" size={24} color={body ? colors.onColor : colors.textSecondary} />}
          </Tap>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1, minWidth: 0 },
  loading: { marginTop: 60 },
  message: { marginTop: 48, textAlign: 'center' },
  center: { textAlign: 'center', marginTop: 28, paddingHorizontal: 16 },
  content: { paddingBottom: 24 },
  comments: column,
  moreReplies: { flexDirection: 'row', alignItems: 'center', gap: 10, height: MIN_TOUCH, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#2b2f34' },
  dots: { width: AVATAR, alignItems: 'center', gap: 4 },
  dot: { width: 2.5, height: 2.5, borderRadius: 1.25, backgroundColor: '#5a6068' },
  moreText: { fontFamily: fonts.bodyMedium, fontSize: 14.5 },
  footer: { borderTopWidth: 1, borderTopColor: colors.divider, paddingTop: 10, paddingHorizontal: 16 },
  failed: { ...column, marginBottom: 8 },
  write: { ...column, flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  input: {
    flex: 1, minHeight: MIN_TOUCH, maxHeight: 120, borderRadius: 22, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.cardBorder, fontFamily: fonts.body, fontSize: 16, lineHeight: 21, color: colors.text,
  },
  send: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
